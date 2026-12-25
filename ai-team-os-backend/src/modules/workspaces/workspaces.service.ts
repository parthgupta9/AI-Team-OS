import { randomBytes } from "node:crypto";
import { Prisma } from "../../generated/prisma/client.js";
import type { WorkspaceRole } from "../../generated/prisma/enums.js";
import { prisma } from "../../config/database.js";
import { sendEmail } from "../../config/mailer.js";
import { enqueueNotification } from "../../queues/notification.queue.js";
import { AppError } from "../../utils/app-error.js";
import { toSlug } from "../../utils/slug.js";
import { WORKSPACE_ROLE_PRIORITY } from "../../middleware/require-workspace-role.js";
import type {
  CreateInvitationInput,
  CreateWorkspaceInput,
} from "./workspaces.schema.js";

const INVITATION_EXPIRY_DAYS = 7;

async function resolveUniqueWorkspaceSlug(
  organizationId: string,
  requestedSlug: string | undefined,
  name: string,
): Promise<string> {
  if (requestedSlug) {
    const existing = await prisma.workspace.findUnique({
      where: {
        organizationId_slug: {
          organizationId,
          slug: requestedSlug,
        },
      },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(
        "A workspace with this slug already exists in this organization",
        409,
      );
    }
    return requestedSlug;
  }

  const baseSlug = toSlug(name) || "workspace";
  const existing = await prisma.workspace.findUnique({
    where: {
      organizationId_slug: {
        organizationId,
        slug: baseSlug,
      },
    },
    select: { id: true },
  });

  if (!existing) {
    return baseSlug;
  }

  return `${baseSlug.slice(0, 52)}-${randomBytes(3).toString("hex")}`;
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
) {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
    select: { id: true, ownerId: true },
  });

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  if (organization.ownerId !== userId) {
    const adminMembership = await prisma.workspaceMember.findFirst({
      where: {
        userId,
        workspace: { organizationId: organization.id },
        role: { in: ["OWNER", "ADMIN"] },
      },
      select: { id: true },
    });

    if (!adminMembership) {
      throw new AppError(
        "Forbidden: only organization owners or workspace admins can create workspaces",
        403,
      );
    }
  }

  const slug = await resolveUniqueWorkspaceSlug(
    organization.id,
    input.slug,
    input.name,
  );

  try {
    return await prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          organizationId: organization.id,
          name: input.name,
          slug,
        },
      });

      const membership = await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: "OWNER",
        },
      });

      return { workspace, membership };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "A workspace with this slug already exists in this organization",
        409,
      );
    }
    throw error;
  }
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          _count: {
            select: { members: true },
          },
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  return memberships.map((membership) => ({
    id: membership.workspace.id,
    name: membership.workspace.name,
    slug: membership.workspace.slug,
    organizationId: membership.workspace.organizationId,
    organization: membership.workspace.organization,
    role: membership.role,
    memberCount: membership.workspace._count.members,
    joinedAt: membership.joinedAt,
    createdAt: membership.workspace.createdAt,
  }));
}

export async function getWorkspaceDetails(
  workspaceId: string,
  role: WorkspaceRole,
) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      _count: {
        select: { members: true },
      },
    },
  });

  if (!workspace) {
    throw new AppError("Workspace not found", 404);
  }

  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    organizationId: workspace.organizationId,
    organization: workspace.organization,
    role,
    memberCount: workspace._count.members,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  };
}

export async function listWorkspaceMembers(workspaceId: string) {
  return prisma.workspaceMember.findMany({
    where: { workspaceId },
    select: {
      id: true,
      role: true,
      joinedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  memberId: string,
  actorRole: WorkspaceRole,
  newRole: Exclude<WorkspaceRole, "OWNER">,
) {
  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { id: true, role: true },
  });

  if (!target) {
    throw new AppError("Workspace member not found", 404);
  }

  if (target.role === "OWNER") {
    throw new AppError("Cannot change the role of a workspace owner", 403);
  }

  if (
    target.role === "ADMIN" &&
    WORKSPACE_ROLE_PRIORITY[actorRole] < WORKSPACE_ROLE_PRIORITY.OWNER
  ) {
    throw new AppError("Only workspace owners can modify admin roles", 403);
  }

  return prisma.workspaceMember.update({
    where: { id: target.id },
    data: { role: newRole },
    select: {
      id: true,
      role: true,
      joinedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

export async function removeWorkspaceMember(
  workspaceId: string,
  memberId: string,
  actorUserId: string,
  actorRole: WorkspaceRole,
) {
  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { id: true, userId: true, role: true },
  });

  if (!target) {
    throw new AppError("Workspace member not found", 404);
  }

  if (target.role === "OWNER") {
    throw new AppError("Workspace owners cannot be removed", 403);
  }

  const isSelfRemoval = target.userId === actorUserId;

  if (!isSelfRemoval) {
    if (
      WORKSPACE_ROLE_PRIORITY[actorRole] < WORKSPACE_ROLE_PRIORITY.ADMIN
    ) {
      throw new AppError(
        "Forbidden: only admins or owners can remove other members",
        403,
      );
    }

    if (
      target.role === "ADMIN" &&
      WORKSPACE_ROLE_PRIORITY[actorRole] < WORKSPACE_ROLE_PRIORITY.OWNER
    ) {
      throw new AppError("Only workspace owners can remove admins", 403);
    }
  }

  await prisma.workspaceMember.delete({
    where: { id: target.id },
  });
}

export async function createWorkspaceInvitation(
  workspaceId: string,
  invitedById: string,
  input: CreateInvitationInput,
) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: existingUser.id,
        },
      },
      select: { id: true },
    });

    if (existingMember) {
      throw new AppError("User is already a member of this workspace", 409);
    }
  }

  const existingPending = await prisma.workspaceInvitation.findFirst({
    where: {
      workspaceId,
      email: input.email,
      status: "PENDING",
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });

  if (existingPending) {
    throw new AppError(
      "An active invitation already exists for this email",
      409,
    );
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITATION_EXPIRY_DAYS);

  const invitation = await prisma.workspaceInvitation.create({
    data: {
      workspaceId,
      email: input.email,
      role: input.role,
      token: randomBytes(24).toString("hex"),
      invitedById,
      expiresAt,
    },
    include: {
      workspace: {
        select: {
          name: true,
          organization: {
            select: { name: true },
          },
        },
      },
      invitedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  const frontendUrl =
    process.env.FRONTEND_URL ??
    process.env.CORS_ORIGIN?.split(",")[0]?.trim() ??
    "http://localhost:3000";
  const inviteLink = `${frontendUrl}/dashboard?invite=${invitation.token}`;

  try {
    await sendEmail({
      to: invitation.email,
      subject: `You're invited to join ${invitation.workspace.name} on AI Team OS`,
      text: [
        `${invitation.invitedBy.name} invited you to join the "${invitation.workspace.name}" workspace (${invitation.workspace.organization.name}) as ${invitation.role}.`,
        "",
        `Accept your invitation here: ${inviteLink}`,
        `Or paste this token on your Dashboard: ${invitation.token}`,
        "",
        `This invitation expires on ${expiresAt.toDateString()}.`,
      ].join("\n"),
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 12px;">
          <h2 style="margin: 0 0 12px; color: #09090b;">You're invited to AI Team OS</h2>
          <p style="color: #3f3f46; line-height: 1.5;">
            <strong>${invitation.invitedBy.name}</strong> invited you to join
            <strong>${invitation.workspace.name}</strong> (${invitation.workspace.organization.name})
            as <strong>${invitation.role}</strong>.
          </p>
          <p style="margin: 24px 0;">
            <a href="${inviteLink}" style="display: inline-block; background: #09090b; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600;">
              Accept Invitation
            </a>
          </p>
          <p style="font-size: 12px; color: #71717a;">
            Or paste this token on your dashboard:<br />
            <code style="background: #f4f4f5; padding: 4px 6px; border-radius: 4px;">${invitation.token}</code>
          </p>
          <p style="font-size: 12px; color: #a1a1aa; margin-top: 20px;">
            Expires on ${expiresAt.toDateString()}.
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error(
      "Failed to send workspace invitation email:",
      error instanceof Error ? error.message : String(error),
    );
  }

  if (existingUser) {
    await enqueueNotification({
      userId: existingUser.id,
      workspaceId,
      type: "WORKSPACE_INVITE",
      title: `Invited to ${invitation.workspace.name}`,
      body: `${invitation.invitedBy.name} invited you as ${invitation.role}.`,
      link: `/dashboard?invite=${invitation.token}`,
    });
  }

  return invitation;
}

export async function listWorkspaceInvitations(workspaceId: string) {
  return prisma.workspaceInvitation.findMany({
    where: { workspaceId },
    include: {
      invitedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeWorkspaceInvitation(
  workspaceId: string,
  invitationId: string,
) {
  const invitation = await prisma.workspaceInvitation.findFirst({
    where: { id: invitationId, workspaceId },
    select: { id: true, status: true },
  });

  if (!invitation) {
    throw new AppError("Invitation not found", 404);
  }

  if (invitation.status !== "PENDING") {
    throw new AppError("Only pending invitations can be revoked", 400);
  }

  return prisma.workspaceInvitation.update({
    where: { id: invitation.id },
    data: { status: "REVOKED" },
  });
}

export async function acceptWorkspaceInvitation(
  token: string,
  userId: string,
  userEmail: string,
) {
  const invitation = await prisma.workspaceInvitation.findUnique({
    where: { token },
  });

  if (!invitation) {
    throw new AppError("Invitation not found", 404);
  }

  if (invitation.status !== "PENDING") {
    throw new AppError(
      `Invitation is no longer valid (status: ${invitation.status})`,
      400,
    );
  }

  if (invitation.expiresAt <= new Date()) {
    await prisma.workspaceInvitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new AppError("Invitation has expired", 400);
  }

  if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
    throw new AppError(
      "Forbidden: this invitation was sent to a different email address",
      403,
    );
  }

  return prisma.$transaction(async (tx) => {
    const existingMember = await tx.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: invitation.workspaceId,
          userId,
        },
      },
    });

    const membership =
      existingMember ??
      (await tx.workspaceMember.create({
        data: {
          workspaceId: invitation.workspaceId,
          userId,
          role: invitation.role,
        },
      }));

    await tx.workspaceInvitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED" },
    });

    return membership;
  });
}

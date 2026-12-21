import { randomBytes } from "node:crypto";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import { toSlug } from "../../utils/slug.js";
import type { CreateOrganizationInput } from "./organizations.schema.js";

async function resolveUniqueOrgSlug(
  requestedSlug: string | undefined,
  name: string,
): Promise<string> {
  if (requestedSlug) {
    const existing = await prisma.organization.findUnique({
      where: { slug: requestedSlug },
      select: { id: true },
    });
    if (existing) {
      throw new AppError("An organization with this slug already exists", 409);
    }
    return requestedSlug;
  }

  const baseSlug = toSlug(name) || "org";
  const existing = await prisma.organization.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });

  if (!existing) {
    return baseSlug;
  }

  return `${baseSlug.slice(0, 52)}-${randomBytes(3).toString("hex")}`;
}

export async function createOrganization(
  userId: string,
  input: CreateOrganizationInput,
) {
  const orgSlug = await resolveUniqueOrgSlug(input.slug, input.name);
  const workspaceName = input.initialWorkspaceName ?? "General";
  const workspaceSlug = toSlug(workspaceName) || "general";

  try {
    return await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: input.name,
          slug: orgSlug,
          ownerId: userId,
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          organizationId: organization.id,
          name: workspaceName,
          slug: workspaceSlug,
        },
      });

      const membership = await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: "OWNER",
        },
      });

      return { organization, workspace, membership };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("An organization with this slug already exists", 409);
    }
    throw error;
  }
}

export async function listUserOrganizations(userId: string) {
  return prisma.organization.findMany({
    where: {
      OR: [
        { ownerId: userId },
        {
          workspaces: {
            some: {
              members: {
                some: { userId },
              },
            },
          },
        },
      ],
    },
    include: {
      _count: {
        select: { workspaces: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

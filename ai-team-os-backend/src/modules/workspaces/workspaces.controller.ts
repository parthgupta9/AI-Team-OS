import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createInvitationSchema,
  createWorkspaceSchema,
  updateMemberRoleSchema,
} from "./workspaces.schema.js";
import {
  acceptWorkspaceInvitation,
  createWorkspace,
  createWorkspaceInvitation,
  getWorkspaceDetails,
  listUserWorkspaces,
  listWorkspaceInvitations,
  listWorkspaceMembers,
  removeWorkspaceMember,
  revokeWorkspaceInvitation,
  updateWorkspaceMemberRole,
} from "./workspaces.service.js";

const uuidSchema = z.uuid();

function handleControllerError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
  contextMessage: string,
) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      success: false,
      message: error.message,
    });
  }

  request.log.error(error, contextMessage);
  return reply.status(500).send({
    success: false,
    message: "Internal server error",
  });
}

export async function createWorkspaceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createWorkspaceSchema.safeParse(request.body);

  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const result = await createWorkspace(request.user.sub, parsed.data);
    return reply.status(201).send({
      success: true,
      message: "Workspace created successfully",
      data: result,
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error creating workspace",
    );
  }
}

export async function listWorkspacesController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const workspaces = await listUserWorkspaces(request.user.sub);
    return reply.status(200).send({
      success: true,
      data: { workspaces },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error listing workspaces",
    );
  }
}

export async function getWorkspaceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const member = request.workspaceMember!;
    const workspace = await getWorkspaceDetails(member.workspaceId, member.role);
    return reply.status(200).send({
      success: true,
      data: { workspace },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error fetching workspace",
    );
  }
}

export async function listMembersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const members = await listWorkspaceMembers(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { members },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error listing workspace members",
    );
  }
}

export async function updateMemberRoleController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { memberId?: string };
  if (!params.memberId || !uuidSchema.safeParse(params.memberId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid memberId parameter is required",
    });
  }

  const parsed = updateMemberRoleSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const actor = request.workspaceMember!;
    const member = await updateWorkspaceMemberRole(
      actor.workspaceId,
      params.memberId,
      actor.role,
      parsed.data.role,
    );
    return reply.status(200).send({
      success: true,
      message: "Member role updated successfully",
      data: { member },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error updating member role",
    );
  }
}

export async function removeMemberController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { memberId?: string };
  if (!params.memberId || !uuidSchema.safeParse(params.memberId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid memberId parameter is required",
    });
  }

  try {
    const actor = request.workspaceMember!;
    await removeWorkspaceMember(
      actor.workspaceId,
      params.memberId,
      actor.userId,
      actor.role,
    );
    return reply.status(200).send({
      success: true,
      message: "Member removed from workspace",
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error removing workspace member",
    );
  }
}

export async function createInvitationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createInvitationSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const actor = request.workspaceMember!;
    const invitation = await createWorkspaceInvitation(
      actor.workspaceId,
      actor.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Invitation created successfully",
      data: { invitation },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error creating invitation",
    );
  }
}

export async function listInvitationsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const invitations = await listWorkspaceInvitations(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { invitations },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error listing invitations",
    );
  }
}

export async function revokeInvitationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { invitationId?: string };
  if (
    !params.invitationId ||
    !uuidSchema.safeParse(params.invitationId).success
  ) {
    return reply.status(400).send({
      success: false,
      message: "Valid invitationId parameter is required",
    });
  }

  try {
    const invitation = await revokeWorkspaceInvitation(
      request.workspaceMember!.workspaceId,
      params.invitationId,
    );
    return reply.status(200).send({
      success: true,
      message: "Invitation revoked",
      data: { invitation },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error revoking invitation",
    );
  }
}

export async function acceptInvitationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { token?: string };
  if (!params.token || params.token.trim().length < 16) {
    return reply.status(400).send({
      success: false,
      message: "Valid invitation token is required",
    });
  }

  try {
    const membership = await acceptWorkspaceInvitation(
      params.token,
      request.user.sub,
      request.user.email,
    );
    return reply.status(200).send({
      success: true,
      message: "Invitation accepted",
      data: { membership },
    });
  } catch (error) {
    return handleControllerError(
      error,
      request,
      reply,
      "Unexpected error accepting invitation",
    );
  }
}

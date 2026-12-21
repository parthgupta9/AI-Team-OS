import type { FastifyReply, FastifyRequest, preHandlerHookHandler } from "fastify";
import { z } from "zod";
import { prisma } from "../config/database.js";
import type { WorkspaceRole } from "../generated/prisma/enums.js";

export const WORKSPACE_ROLE_PRIORITY: Record<WorkspaceRole, number> = {
  GUEST: 1,
  MEMBER: 2,
  MANAGER: 3,
  ADMIN: 4,
  OWNER: 5,
};

export interface WorkspaceMemberContext {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
}

declare module "fastify" {
  interface FastifyRequest {
    workspaceMember?: WorkspaceMemberContext;
  }
}

const uuidSchema = z.uuid();

export function requireWorkspaceRole(
  minRole: WorkspaceRole,
): preHandlerHookHandler {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const params = request.params as { workspaceId?: string } | undefined;
    const workspaceId = params?.workspaceId;

    if (!workspaceId || !uuidSchema.safeParse(workspaceId).success) {
      return reply.status(400).send({
        success: false,
        message: "Valid workspaceId parameter is required",
      });
    }

    const member = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: request.user.sub,
        },
      },
      select: {
        id: true,
        workspaceId: true,
        userId: true,
        role: true,
      },
    });

    if (!member) {
      return reply.status(403).send({
        success: false,
        message: "Forbidden: you do not have access to this workspace",
      });
    }

    if (
      WORKSPACE_ROLE_PRIORITY[member.role] < WORKSPACE_ROLE_PRIORITY[minRole]
    ) {
      return reply.status(403).send({
        success: false,
        message: `Forbidden: requires ${minRole} role or higher`,
      });
    }

    request.workspaceMember = member;
  };
}

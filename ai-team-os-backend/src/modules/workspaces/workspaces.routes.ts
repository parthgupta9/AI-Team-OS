import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  acceptInvitationController,
  createInvitationController,
  createWorkspaceController,
  getWorkspaceController,
  listInvitationsController,
  listMembersController,
  listWorkspacesController,
  removeMemberController,
  revokeInvitationController,
  updateMemberRoleController,
} from "./workspaces.controller.js";

export async function workspaceRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post("/", createWorkspaceController);
  app.get("/", listWorkspacesController);
  app.post("/invitations/:token/accept", acceptInvitationController);

  app.get(
    "/:workspaceId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    getWorkspaceController,
  );
  app.get(
    "/:workspaceId/members",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listMembersController,
  );
  app.patch(
    "/:workspaceId/members/:memberId",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    updateMemberRoleController,
  );
  app.delete(
    "/:workspaceId/members/:memberId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    removeMemberController,
  );
  app.get(
    "/:workspaceId/invitations",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    listInvitationsController,
  );
  app.post(
    "/:workspaceId/invitations",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    createInvitationController,
  );
  app.delete(
    "/:workspaceId/invitations/:invitationId",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    revokeInvitationController,
  );
}

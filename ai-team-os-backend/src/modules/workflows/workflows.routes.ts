import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  createWorkflowController,
  deleteWorkflowController,
  listWorkflowExecutionsController,
  listWorkflowsController,
  triggerWorkflowController,
  updateWorkflowController,
} from "./workflows.controller.js";

export async function workflowRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/",
    { preHandler: [requireWorkspaceRole("MANAGER")] },
    createWorkflowController,
  );
  app.get(
    "/",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listWorkflowsController,
  );
  app.get(
    "/executions",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listWorkflowExecutionsController,
  );
  app.patch(
    "/:workflowId",
    { preHandler: [requireWorkspaceRole("MANAGER")] },
    updateWorkflowController,
  );
  app.delete(
    "/:workflowId",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    deleteWorkflowController,
  );
  app.post(
    "/:workflowId/trigger",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    triggerWorkflowController,
  );
}

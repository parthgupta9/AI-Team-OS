import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  createProjectController,
  deleteProjectController,
  getProjectController,
  listProjectsController,
  updateProjectController,
} from "./projects.controller.js";

export async function projectRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    createProjectController,
  );
  app.get(
    "/",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listProjectsController,
  );
  app.get(
    "/:projectId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    getProjectController,
  );
  app.patch(
    "/:projectId",
    { preHandler: [requireWorkspaceRole("MANAGER")] },
    updateProjectController,
  );
  app.delete(
    "/:projectId",
    { preHandler: [requireWorkspaceRole("ADMIN")] },
    deleteProjectController,
  );
}

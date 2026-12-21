import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  addCommentController,
  createTaskController,
  deleteTaskController,
  getTaskController,
  listProjectTasksController,
  updateTaskController,
} from "./tasks.controller.js";

export async function taskRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/projects/:projectId/tasks",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    createTaskController,
  );
  app.get(
    "/projects/:projectId/tasks",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listProjectTasksController,
  );

  app.get(
    "/tasks/:taskId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    getTaskController,
  );
  app.patch(
    "/tasks/:taskId",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    updateTaskController,
  );
  app.delete(
    "/tasks/:taskId",
    { preHandler: [requireWorkspaceRole("MANAGER")] },
    deleteTaskController,
  );
  app.post(
    "/tasks/:taskId/comments",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    addCommentController,
  );
}

import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  createDocumentController,
  deleteDocumentController,
  getDocumentController,
  listDocumentsController,
  queryDocumentsController,
  updateDocumentController,
} from "./documents.controller.js";

export async function documentRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    createDocumentController,
  );
  app.get(
    "/",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listDocumentsController,
  );
  app.post(
    "/query",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    queryDocumentsController,
  );
  app.get(
    "/:documentId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    getDocumentController,
  );
  app.patch(
    "/:documentId",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    updateDocumentController,
  );
  app.delete(
    "/:documentId",
    { preHandler: [requireWorkspaceRole("MANAGER")] },
    deleteDocumentController,
  );
}

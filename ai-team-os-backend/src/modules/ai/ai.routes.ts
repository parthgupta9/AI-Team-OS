import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  approveAgentRunController,
  createAiConversationController,
  getAiConversationController,
  listAgentRunsController,
  listAiConversationsController,
  runAgentController,
  sendAiMessageController,
} from "./ai.controller.js";

export async function aiRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/conversations",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    createAiConversationController,
  );
  app.get(
    "/conversations",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listAiConversationsController,
  );
  app.get(
    "/conversations/:conversationId",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    getAiConversationController,
  );
  app.post(
    "/conversations/:conversationId/messages",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    sendAiMessageController,
  );

  app.get(
    "/agents/runs",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listAgentRunsController,
  );
  app.post(
    "/agents/run",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    runAgentController,
  );
  app.post(
    "/agents/runs/:runId/approve",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    approveAgentRunController,
  );
}

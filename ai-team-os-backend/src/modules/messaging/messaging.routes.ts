import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  createChannelController,
  createDirectChannelController,
  listChannelsController,
  listMessagesController,
  markChannelReadController,
  sendMessageController,
} from "./messaging.controller.js";

export async function messagingRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/channels",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    createChannelController,
  );
  app.post(
    "/channels/direct",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    createDirectChannelController,
  );
  app.get(
    "/channels",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listChannelsController,
  );
  app.get(
    "/channels/:channelId/messages",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listMessagesController,
  );
  app.post(
    "/channels/:channelId/messages",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    sendMessageController,
  );
  app.post(
    "/channels/:channelId/read",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    markChannelReadController,
  );
}

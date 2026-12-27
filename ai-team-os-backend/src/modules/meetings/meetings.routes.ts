import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import { requireWorkspaceRole } from "../../middleware/require-workspace-role.js";
import {
  createMeetingController,
  createMeetingTokenController,
  listMeetingsController,
  summarizeMeetingController,
  updateMeetingController,
} from "./meetings.controller.js";

export async function meetingRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post(
    "/",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    createMeetingController,
  );
  app.get(
    "/",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    listMeetingsController,
  );
  app.patch(
    "/:meetingId",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    updateMeetingController,
  );
  app.post(
    "/:meetingId/summarize",
    { preHandler: [requireWorkspaceRole("MEMBER")] },
    summarizeMeetingController,
  );
  app.post(
    "/:meetingId/token",
    { preHandler: [requireWorkspaceRole("GUEST")] },
    createMeetingTokenController,
  );
}

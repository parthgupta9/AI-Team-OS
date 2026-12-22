import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import {
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from "./notifications.controller.js";

export async function notificationRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.get("/", listNotificationsController);
  app.patch("/:notificationId/read", markNotificationReadController);
  app.post("/read-all", markAllNotificationsReadController);
}

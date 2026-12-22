import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.service.js";

const uuidSchema = z.uuid();

export async function listNotificationsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const data = await listUserNotifications(request.user.sub);
    return reply.status(200).send({
      success: true,
      data,
    });
  } catch (error) {
    request.log.error(error, "Error listing notifications");
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function markNotificationReadController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { notificationId?: string };
  if (
    !params.notificationId ||
    !uuidSchema.safeParse(params.notificationId).success
  ) {
    return reply.status(400).send({
      success: false,
      message: "Valid notificationId parameter is required",
    });
  }

  try {
    const notification = await markNotificationRead(
      request.user.sub,
      params.notificationId,
    );
    return reply.status(200).send({
      success: true,
      data: { notification },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        message: error.message,
      });
    }
    request.log.error(error, "Error marking notification read");
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function markAllNotificationsReadController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const updatedCount = await markAllNotificationsRead(request.user.sub);
    return reply.status(200).send({
      success: true,
      data: { updatedCount },
    });
  } catch (error) {
    request.log.error(error, "Error marking all notifications read");
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

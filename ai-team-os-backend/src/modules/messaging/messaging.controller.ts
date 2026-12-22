import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { emitNewMessage } from "../../plugins/socket.js";
import { AppError } from "../../utils/app-error.js";
import {
  createChannelSchema,
  createDirectChannelSchema,
  listMessagesQuerySchema,
  sendMessageSchema,
} from "./messaging.schema.js";
import {
  createChannel,
  createMessage,
  getOrCreateDirectChannel,
  listChannelMessages,
  listWorkspaceChannels,
  markChannelRead,
} from "./messaging.service.js";

const uuidSchema = z.uuid();

function handleError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
  context: string,
) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      success: false,
      message: error.message,
    });
  }

  request.log.error(error, context);
  return reply.status(500).send({
    success: false,
    message: "Internal server error",
  });
}

export async function createChannelController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createChannelSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const channel = await createChannel(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Channel created successfully",
      data: { channel },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating channel");
  }
}

export async function createDirectChannelController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createDirectChannelSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const channel = await getOrCreateDirectChannel(
      member.workspaceId,
      member.userId,
      parsed.data.targetUserId,
    );
    return reply.status(200).send({
      success: true,
      data: { channel },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error opening direct channel");
  }
}

export async function listChannelsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const member = request.workspaceMember!;
    const channels = await listWorkspaceChannels(
      member.workspaceId,
      member.userId,
    );
    return reply.status(200).send({
      success: true,
      data: { channels },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing channels");
  }
}

export async function listMessagesController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { channelId?: string };
  if (!params.channelId || !uuidSchema.safeParse(params.channelId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid channelId parameter is required",
    });
  }

  const queryParsed = listMessagesQuerySchema.safeParse(request.query);
  if (!queryParsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Invalid query parameters",
      errors: z.flattenError(queryParsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const messages = await listChannelMessages(
      member.workspaceId,
      params.channelId,
      member.userId,
      queryParsed.data.limit,
    );
    return reply.status(200).send({
      success: true,
      data: { messages },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing messages");
  }
}

export async function sendMessageController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { channelId?: string };
  if (!params.channelId || !uuidSchema.safeParse(params.channelId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid channelId parameter is required",
    });
  }

  const parsed = sendMessageSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const message = await createMessage(
      member.workspaceId,
      params.channelId,
      member.userId,
      parsed.data.content,
    );

    emitNewMessage(params.channelId, message);

    return reply.status(201).send({
      success: true,
      data: { message },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error sending message");
  }
}

export async function markChannelReadController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { channelId?: string };
  if (!params.channelId || !uuidSchema.safeParse(params.channelId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid channelId parameter is required",
    });
  }

  try {
    const member = request.workspaceMember!;
    await markChannelRead(member.workspaceId, params.channelId, member.userId);
    return reply.status(200).send({
      success: true,
      message: "Channel marked as read",
    });
  } catch (error) {
    return handleError(error, request, reply, "Error marking channel read");
  }
}

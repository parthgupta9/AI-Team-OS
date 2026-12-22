import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createAiConversationSchema,
  runAgentSchema,
  sendAiMessageSchema,
} from "./ai.schema.js";
import {
  approveAgentRun,
  createAiConversation,
  getAiConversation,
  listAgentRuns,
  listAiConversations,
  runWorkspaceAgent,
  sendAiMessage,
} from "./ai.service.js";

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

export async function createAiConversationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createAiConversationSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const conversation = await createAiConversation(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      data: { conversation },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating AI conversation");
  }
}

export async function listAiConversationsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const member = request.workspaceMember!;
    const conversations = await listAiConversations(
      member.workspaceId,
      member.userId,
    );
    return reply.status(200).send({
      success: true,
      data: { conversations },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing AI conversations");
  }
}

export async function getAiConversationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { conversationId?: string };
  if (
    !params.conversationId ||
    !uuidSchema.safeParse(params.conversationId).success
  ) {
    return reply.status(400).send({
      success: false,
      message: "Valid conversationId parameter is required",
    });
  }

  try {
    const member = request.workspaceMember!;
    const conversation = await getAiConversation(
      member.workspaceId,
      member.userId,
      params.conversationId,
    );
    return reply.status(200).send({
      success: true,
      data: { conversation },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error fetching AI conversation");
  }
}

export async function sendAiMessageController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { conversationId?: string };
  if (
    !params.conversationId ||
    !uuidSchema.safeParse(params.conversationId).success
  ) {
    return reply.status(400).send({
      success: false,
      message: "Valid conversationId parameter is required",
    });
  }

  const parsed = sendAiMessageSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const result = await sendAiMessage(
      member.workspaceId,
      member.userId,
      params.conversationId,
      parsed.data.content,
    );
    return reply.status(201).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(error, request, reply, "Error sending AI message");
  }
}

export async function runAgentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = runAgentSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const run = await runWorkspaceAgent(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      data: { run },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error running workspace agent");
  }
}

export async function listAgentRunsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const runs = await listAgentRuns(request.workspaceMember!.workspaceId);
    return reply.status(200).send({
      success: true,
      data: { runs },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing agent runs");
  }
}

export async function approveAgentRunController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { runId?: string };
  if (!params.runId || !uuidSchema.safeParse(params.runId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid runId parameter is required",
    });
  }

  try {
    const member = request.workspaceMember!;
    const run = await approveAgentRun(
      member.workspaceId,
      member.userId,
      params.runId,
    );
    return reply.status(200).send({
      success: true,
      data: { run },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error approving agent run");
  }
}

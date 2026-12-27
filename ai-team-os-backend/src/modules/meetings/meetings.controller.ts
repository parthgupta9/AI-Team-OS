import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createMeetingSchema,
  updateMeetingSchema,
} from "./meetings.schema.js";
import {
  createMeeting,
  createMeetingJoinToken,
  listWorkspaceMeetings,
  summarizeMeeting,
  updateMeeting,
} from "./meetings.service.js";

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

export async function createMeetingController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createMeetingSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const meeting = await createMeeting(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      data: { meeting },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating meeting");
  }
}

export async function listMeetingsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const meetings = await listWorkspaceMeetings(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { meetings },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing meetings");
  }
}

export async function updateMeetingController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { meetingId?: string };
  if (!params.meetingId || !uuidSchema.safeParse(params.meetingId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid meetingId parameter is required",
    });
  }

  const parsed = updateMeetingSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const meeting = await updateMeeting(
      request.workspaceMember!.workspaceId,
      params.meetingId,
      parsed.data,
    );
    return reply.status(200).send({
      success: true,
      data: { meeting },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error updating meeting");
  }
}

export async function summarizeMeetingController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { meetingId?: string };
  if (!params.meetingId || !uuidSchema.safeParse(params.meetingId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid meetingId parameter is required",
    });
  }

  try {
    const meeting = await summarizeMeeting(
      request.workspaceMember!.workspaceId,
      params.meetingId,
    );
    return reply.status(200).send({
      success: true,
      data: { meeting },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error summarizing meeting");
  }
}

export async function createMeetingTokenController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { meetingId?: string };
  if (!params.meetingId || !uuidSchema.safeParse(params.meetingId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid meetingId parameter is required",
    });
  }

  try {
    const member = request.workspaceMember!;
    const joinInfo = await createMeetingJoinToken(
      member.workspaceId,
      params.meetingId,
      member.userId,
    );
    return reply.status(200).send({
      success: true,
      data: joinInfo,
    });
  } catch (error) {
    return handleError(error, request, reply, "Error issuing meeting token");
  }
}

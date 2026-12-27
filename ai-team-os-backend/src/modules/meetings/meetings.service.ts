import { randomBytes } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import { generateLlmCompletion } from "../ai/llm.client.js";
import type {
  CreateMeetingInput,
  UpdateMeetingInput,
} from "./meetings.schema.js";

const creatorSelect = {
  id: true,
  name: true,
  email: true,
} as const;

export async function createMeeting(
  workspaceId: string,
  createdById: string,
  input: CreateMeetingInput,
) {
  const roomName = `aiteamos-${workspaceId.slice(0, 8)}-${randomBytes(4).toString("hex")}`;

  return prisma.meeting.create({
    data: {
      workspaceId,
      createdById,
      title: input.title,
      description: input.description,
      roomName,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      notes: input.notes,
    },
    include: {
      createdBy: { select: creatorSelect },
    },
  });
}

export async function listWorkspaceMeetings(workspaceId: string) {
  return prisma.meeting.findMany({
    where: { workspaceId },
    include: {
      createdBy: { select: creatorSelect },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateMeeting(
  workspaceId: string,
  meetingId: string,
  input: UpdateMeetingInput,
) {
  const existing = await prisma.meeting.findFirst({
    where: { id: meetingId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Meeting not found", 404);
  }

  return prisma.meeting.update({
    where: { id: existing.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: {
      createdBy: { select: creatorSelect },
    },
  });
}

export async function summarizeMeeting(workspaceId: string, meetingId: string) {
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, workspaceId },
  });

  if (!meeting) {
    throw new AppError("Meeting not found", 404);
  }

  const notes = meeting.notes?.trim();
  if (!notes) {
    throw new AppError("Add meeting notes before generating a summary", 400);
  }

  const lines = notes
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const extractedActions = lines
    .filter(
      (l) =>
        /^[-*]\s+/.test(l) ||
        /\b(todo|action|follow up|assign|ship|fix|review)\b/i.test(l),
    )
    .map((l) => l.replace(/^[-*]\s+/, ""))
    .slice(0, 8);

  const actionItems =
    extractedActions.length > 0
      ? extractedActions
      : lines.slice(0, 3);

  const llm = await generateLlmCompletion({
    systemPrompt:
      "Summarize the meeting notes in 2-3 concise sentences.",
    userPrompt: `Meeting: ${meeting.title}\n\nNotes:\n${notes}`,
  });

  const aiSummary =
    llm.provider === "local-fallback"
      ? `Summary for "${meeting.title}": Discussed ${lines.length} topic(s) and captured ${actionItems.length} action item(s).`
      : llm.content;

  return prisma.meeting.update({
    where: { id: meeting.id },
    data: {
      aiSummary,
      actionItems,
    },
    include: {
      createdBy: { select: creatorSelect },
    },
  });
}

export async function createMeetingJoinToken(
  workspaceId: string,
  meetingId: string,
  userId: string,
) {
  const livekitUrl = process.env.LIVEKIT_URL?.trim();
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();

  if (!livekitUrl || !apiKey || !apiSecret) {
    throw new AppError(
      "LiveKit is not configured on the server (missing LIVEKIT_URL, LIVEKIT_API_KEY, or LIVEKIT_API_SECRET)",
      503,
    );
  }

  const [meeting, user] = await Promise.all([
    prisma.meeting.findFirst({
      where: { id: meetingId, workspaceId },
      select: { id: true, roomName: true, status: true, title: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    }),
  ]);

  if (!meeting) {
    throw new AppError("Meeting not found", 404);
  }

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (meeting.status === "ENDED") {
    throw new AppError("This meeting has already ended", 400);
  }

  const accessToken = new AccessToken(apiKey, apiSecret, {
    identity: user.id,
    name: user.name,
    ttl: "2h",
  });

  accessToken.addGrant({
    roomJoin: true,
    room: meeting.roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await accessToken.toJwt();

  if (meeting.status === "SCHEDULED") {
    await prisma.meeting.update({
      where: { id: meeting.id },
      data: { status: "LIVE" },
    });
  }

  return {
    token,
    serverUrl: livekitUrl,
    roomName: meeting.roomName,
  };
}

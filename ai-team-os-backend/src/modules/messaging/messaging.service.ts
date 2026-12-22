import { randomBytes } from "node:crypto";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import { toSlug } from "../../utils/slug.js";
import type { CreateChannelInput } from "./messaging.schema.js";

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect;

const channelInclude = {
  members: {
    include: {
      user: { select: userSummarySelect },
    },
  },
  _count: {
    select: {
      messages: true,
    },
  },
} satisfies Prisma.ChannelInclude;

async function resolveUniqueChannelSlug(
  workspaceId: string,
  name: string,
): Promise<string> {
  const baseSlug = toSlug(name) || "channel";
  const existing = await prisma.channel.findUnique({
    where: {
      workspaceId_slug: { workspaceId, slug: baseSlug },
    },
    select: { id: true },
  });

  if (!existing) {
    return baseSlug;
  }

  return `${baseSlug.slice(0, 52)}-${randomBytes(3).toString("hex")}`;
}

export async function createChannel(
  workspaceId: string,
  creatorId: string,
  input: CreateChannelInput,
) {
  const slug = await resolveUniqueChannelSlug(workspaceId, input.name);

  const uniqueMemberIds = Array.from(
    new Set([creatorId, ...(input.memberIds ?? [])]),
  );

  if (uniqueMemberIds.length > 1) {
    const validMembers = await prisma.workspaceMember.findMany({
      where: {
        workspaceId,
        userId: { in: uniqueMemberIds },
      },
      select: { userId: true },
    });

    if (validMembers.length !== uniqueMemberIds.length) {
      throw new AppError(
        "All channel members must belong to this workspace",
        400,
      );
    }
  }

  return prisma.channel.create({
    data: {
      workspaceId,
      name: input.name,
      slug,
      type: input.type,
      description: input.description,
      createdById: creatorId,
      members: {
        create: uniqueMemberIds.map((userId) => ({
          userId,
        })),
      },
    },
    include: channelInclude,
  });
}

export async function getOrCreateDirectChannel(
  workspaceId: string,
  userId: string,
  targetUserId: string,
) {
  if (userId === targetUserId) {
    throw new AppError("Cannot open a direct message with yourself", 400);
  }

  const targetMembership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId: targetUserId },
    },
    include: {
      user: { select: userSummarySelect },
    },
  });

  if (!targetMembership) {
    throw new AppError("Target user is not a member of this workspace", 404);
  }

  const directKey = [userId, targetUserId].sort().join(":");

  const existing = await prisma.channel.findUnique({
    where: {
      workspaceId_directKey: { workspaceId, directKey },
    },
    include: channelInclude,
  });

  if (existing) {
    return existing;
  }

  return prisma.channel.create({
    data: {
      workspaceId,
      name: `dm-${targetMembership.user.name}`,
      directKey,
      type: "DIRECT",
      createdById: userId,
      members: {
        create: [{ userId }, { userId: targetUserId }],
      },
    },
    include: channelInclude,
  });
}

export async function listWorkspaceChannels(
  workspaceId: string,
  userId: string,
) {
  return prisma.channel.findMany({
    where: {
      workspaceId,
      OR: [
        { type: "PUBLIC" },
        {
          members: {
            some: { userId },
          },
        },
      ],
    },
    include: channelInclude,
    orderBy: [{ type: "asc" }, { createdAt: "asc" }],
  });
}

export async function assertChannelAccess(
  workspaceId: string,
  channelId: string,
  userId: string,
) {
  const channel = await prisma.channel.findFirst({
    where: { id: channelId, workspaceId },
    select: {
      id: true,
      type: true,
      workspaceId: true,
    },
  });

  if (!channel) {
    throw new AppError("Channel not found in this workspace", 404);
  }

  if (channel.type !== "PUBLIC") {
    const member = await prisma.channelMember.findUnique({
      where: {
        channelId_userId: { channelId, userId },
      },
      select: { id: true },
    });

    if (!member) {
      throw new AppError(
        "Forbidden: you do not have access to this channel",
        403,
      );
    }
  }

  return channel;
}

export async function listChannelMessages(
  workspaceId: string,
  channelId: string,
  userId: string,
  limit: number,
) {
  await assertChannelAccess(workspaceId, channelId, userId);

  const messages = await prisma.message.findMany({
    where: { workspaceId, channelId },
    include: {
      sender: { select: userSummarySelect },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return messages.reverse();
}

export async function createMessage(
  workspaceId: string,
  channelId: string,
  senderId: string,
  content: string,
) {
  await assertChannelAccess(workspaceId, channelId, senderId);

  return prisma.message.create({
    data: {
      workspaceId,
      channelId,
      senderId,
      content,
    },
    include: {
      sender: { select: userSummarySelect },
    },
  });
}

export async function markChannelRead(
  workspaceId: string,
  channelId: string,
  userId: string,
) {
  await assertChannelAccess(workspaceId, channelId, userId);

  return prisma.channelMember.upsert({
    where: {
      channelId_userId: { channelId, userId },
    },
    update: {
      lastReadAt: new Date(),
    },
    create: {
      channelId,
      userId,
      lastReadAt: new Date(),
    },
  });
}

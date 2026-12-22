import { apiFetch } from "@/lib/api-client";
import type {
  ApiSuccess,
  ChannelItem,
  ChatMessageItem,
} from "@/types/api";

export function listChannels(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ channels: ChannelItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/messaging/channels`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createChannel(
  token: string,
  workspaceId: string,
  payload: {
    name: string;
    type: "PUBLIC" | "PRIVATE";
    description?: string;
  },
): Promise<ApiSuccess<{ channel: ChannelItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/messaging/channels`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function openDirectChannel(
  token: string,
  workspaceId: string,
  targetUserId: string,
): Promise<ApiSuccess<{ channel: ChannelItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/messaging/channels/direct`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ targetUserId }),
    },
  );
}

export function listChannelMessages(
  token: string,
  workspaceId: string,
  channelId: string,
): Promise<ApiSuccess<{ messages: ChatMessageItem[] }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/messaging/channels/${channelId}/messages`,
    {
      method: "GET",
      token,
      cache: "no-store",
    },
  );
}

export function sendChannelMessage(
  token: string,
  workspaceId: string,
  channelId: string,
  content: string,
): Promise<ApiSuccess<{ message: ChatMessageItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/messaging/channels/${channelId}/messages`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ content }),
    },
  );
}

export function markChannelRead(
  token: string,
  workspaceId: string,
  channelId: string,
): Promise<{ success: true; message: string }> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/messaging/channels/${channelId}/read`,
    {
      method: "POST",
      token,
    },
  );
}

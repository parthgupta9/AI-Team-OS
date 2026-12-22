"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createChannel,
  listChannelMessages,
  listChannels,
  markChannelRead,
  openDirectChannel,
  sendChannelMessage,
} from "@/services/messaging.service";
import {
  getWorkspaceDetails,
  listWorkspaceMembers,
  listWorkspaces,
} from "@/services/workspace.service";
import type {
  ChannelItem,
  ChatMessageItem,
  PublicUser,
  WorkspaceMemberItem,
  WorkspaceSummary,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export function MessagingView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState<"PUBLIC" | "PRIVATE">(
    "PUBLIC",
  );
  const [creatingChannel, setCreatingChannel] = useState(false);

  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) ?? null;

  function formatChannelTitle(channel: ChannelItem): string {
    if (channel.type !== "DIRECT") {
      return `# ${channel.name}`;
    }
    const other = channel.members.find((m) => m.user.id !== user?.id);
    return other ? `@ ${other.user.name}` : channel.name;
  }

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to open team messaging.");
          setLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }

    void Promise.all([
      getCurrentUser(token),
      listWorkspaces(token),
      getWorkspaceDetails(token, workspaceId),
      listWorkspaceMembers(token, workspaceId),
      listChannels(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, membersRes, channelsRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setMembers(membersRes.data.members);
        setChannels(channelsRes.data.channels);
        if (channelsRes.data.channels.length > 0) {
          setActiveChannelId(channelsRes.data.channels[0].id);
        }
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load messaging.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const socket = io(API_BASE_URL, {
      auth: { token },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("workspace:join", workspaceId);
    });

    socket.on(
      "presence:update",
      (payload: { workspaceId: string; onlineUserIds: string[] }) => {
        if (payload.workspaceId === workspaceId) {
          setOnlineUserIds(payload.onlineUserIds);
        }
      },
    );

    socket.on("message:new", (msg: ChatMessageItem) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
      );
    });

    socket.on(
      "typing:update",
      (payload: {
        channelId: string;
        userId: string;
        userName?: string;
        isTyping: boolean;
      }) => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (payload.isTyping && payload.userName) {
            next[payload.userId] = payload.userName;
          } else {
            delete next[payload.userId];
          }
          return next;
        });
      },
    );

    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [workspaceId]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !activeChannelId) return;

    let active = true;
    const socket = socketRef.current;

    socket?.emit("channel:join", { workspaceId, channelId: activeChannelId });

    void listChannelMessages(token, workspaceId, activeChannelId)
      .then((res) => {
        if (!active) return;
        setTypingUsers({});
        setMessages(res.data.messages);
        void markChannelRead(token, workspaceId, activeChannelId).catch(
          () => {},
        );
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiClientError) {
          setErrorMessage(error.message);
        }
      });

    return () => {
      active = false;
      socket?.emit("channel:leave", activeChannelId);
    };
  }, [workspaceId, activeChannelId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleCreateChannel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreatingChannel(true);
    setErrorMessage(null);
    try {
      const res = await createChannel(token, workspaceId, {
        name: newChannelName,
        type: newChannelType,
      });
      setNewChannelName("");
      const listRes = await listChannels(token, workspaceId);
      setChannels(listRes.data.channels);
      setActiveChannelId(res.data.channel.id);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create channel",
      );
    } finally {
      setCreatingChannel(false);
    }
  }

  async function handleOpenDm(targetUserId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      const res = await openDirectChannel(token, workspaceId, targetUserId);
      const listRes = await listChannels(token, workspaceId);
      setChannels(listRes.data.channels);
      setActiveChannelId(res.data.channel.id);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to open direct message",
      );
    }
  }

  function handleMessageInputChange(value: string) {
    setMessageText(value);
    if (!activeChannelId || !socketRef.current) return;

    socketRef.current.emit("typing:start", {
      channelId: activeChannelId,
      userName: user?.name,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing:stop", { channelId: activeChannelId });
    }, 1500);
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !activeChannelId || !messageText.trim()) return;

    setSending(true);
    setErrorMessage(null);
    try {
      const res = await sendChannelMessage(
        token,
        workspaceId,
        activeChannelId,
        messageText.trim(),
      );
      setMessageText("");
      socketRef.current?.emit("typing:stop", { channelId: activeChannelId });
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.message.id)
          ? prev
          : [...prev, res.data.message],
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to send message",
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Connecting to Team Messaging...
      </div>
    );
  }

  if (!workspace || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black px-6">
        <div className="max-w-md w-full rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-3">
          <p className="text-sm text-rose-700 dark:text-rose-300">
            {errorMessage ?? "Workspace not found"}
          </p>
          <Link href="/dashboard" className="text-sm underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const typingNames = Object.values(typingUsers);

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      activeWorkspaceId={workspace.id}
      title="Team Messaging"
      subtitle={`${workspace.organization.name} · ${workspace.name}`}
    >
      <div className="space-y-4">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-12 min-h-[560px]">
          <div className="md:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-5 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Channels ({channels.filter((c) => c.type !== "DIRECT").length})
                </p>
                <div className="space-y-1">
                  {channels
                    .filter((c) => c.type !== "DIRECT")
                    .map((channel) => (
                      <button
                        key={channel.id}
                        type="button"
                        onClick={() => setActiveChannelId(channel.id)}
                        className={`w-full text-left rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer flex items-center justify-between ${
                          activeChannelId === channel.id
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-medium"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        }`}
                      >
                        <span className="truncate">
                          {formatChannelTitle(channel)}
                        </span>
                        {channel.type === "PRIVATE" && (
                          <span className="text-[10px] opacity-70">Private</span>
                        )}
                      </button>
                    ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Direct Messages
                </p>
                <div className="space-y-1">
                  {members
                    .filter((m) => m.user.id !== user.id)
                    .map((m) => {
                      const isOnline = onlineUserIds.includes(m.user.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => void handleOpenDm(m.user.id)}
                          className="w-full text-left rounded-lg px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-between cursor-pointer"
                        >
                          <span className="truncate">{m.user.name}</span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isOnline
                                ? "bg-emerald-500"
                                : "bg-zinc-300 dark:bg-zinc-700"
                            }`}
                            title={isOnline ? "Online" : "Offline"}
                          />
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            {workspace.role !== "GUEST" && (
              <form
                onSubmit={(e) => void handleCreateChannel(e)}
                className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2"
              >
                <p className="text-xs font-medium">Create channel</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="general"
                    className="flex-1 min-w-0 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={newChannelType}
                    onChange={(e) =>
                      setNewChannelType(
                        e.target.value as "PUBLIC" | "PRIVATE",
                      )
                    }
                    className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1.5 text-xs"
                  >
                    <option value="PUBLIC" className="bg-white dark:bg-zinc-950">
                      Public
                    </option>
                    <option
                      value="PRIVATE"
                      className="bg-white dark:bg-zinc-950"
                    >
                      Private
                    </option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creatingChannel}
                  className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
                >
                  {creatingChannel ? "Creating..." : "New channel"}
                </button>
              </form>
            )}
          </div>

          <div className="md:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
            {activeChannel ? (
              <>
                <div className="border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-sm">
                      {formatChannelTitle(activeChannel)}
                    </h2>
                    {activeChannel.description && (
                      <p className="text-xs text-zinc-500">
                        {activeChannel.description}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    {onlineUserIds.length} online
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[420px]">
                  {messages.length === 0 ? (
                    <p className="text-sm text-zinc-500 text-center py-12">
                      No messages yet. Say hello!
                    </p>
                  ) : (
                    messages.map((msg) => (
                      <div key={msg.id} className="space-y-0.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold">
                            {msg.sender.name}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            {new Date(msg.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300">
                          {msg.content}
                        </p>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
                  {typingNames.length > 0 && (
                    <p className="text-[11px] text-zinc-500">
                      {typingNames.join(", ")} typing...
                    </p>
                  )}
                  <form
                    onSubmit={(e) => void handleSendMessage(e)}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={messageText}
                      onChange={(e) => handleMessageInputChange(e.target.value)}
                      placeholder={`Message ${formatChannelTitle(activeChannel)}`}
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-500">
                Create a channel or select a teammate to start chatting.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

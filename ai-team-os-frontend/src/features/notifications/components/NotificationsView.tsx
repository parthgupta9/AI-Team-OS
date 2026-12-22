"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notification.service";
import { listWorkspaces } from "@/services/workspace.service";
import type {
  NotificationItem,
  PublicUser,
  WorkspaceSummary,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export function NotificationsView() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to view notifications.");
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
      listNotifications(token),
    ])
      .then(([meRes, wsRes, notifRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(wsRes.data.workspaces);
        setNotifications(notifRes.data.notifications);
        setUnreadCount(notifRes.data.unreadCount);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load notifications.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const socket = io(API_BASE_URL, { auth: { token } });
    socket.on("notification:new", (item: NotificationItem) => {
      setNotifications((prev) =>
        prev.some((n) => n.id === item.id) ? prev : [item, ...prev],
      );
      setUnreadCount((count) => count + 1);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  async function handleMarkRead(notificationId: string) {
    const token = getAccessToken();
    if (!token) return;

    await markNotificationRead(token, notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function handleMarkAllRead() {
    const token = getAccessToken();
    if (!token) return;

    await markAllNotificationsRead(token);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading notifications...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black px-6">
        <div className="max-w-md w-full rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-3">
          <p className="text-sm text-rose-700 dark:text-rose-300">
            {errorMessage ?? "Sign in required"}
          </p>
          <Link href="/login" className="text-sm underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      title="Notifications"
      subtitle={`${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-500">
            Powered by BullMQ background workers + Socket.IO
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
            >
              Mark all as read
            </button>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 divide-y divide-zinc-200 dark:divide-zinc-800">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-zinc-500">
              No notifications yet. Assigning tasks or commenting will trigger
              background notifications.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex flex-wrap items-center justify-between gap-3 ${
                  n.isRead ? "opacity-70" : "bg-zinc-50/70 dark:bg-zinc-900/40"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium">
                      {n.type}
                    </span>
                    <span className="text-sm font-medium">{n.title}</span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {n.body}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link
                      href={n.link}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    >
                      Open
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(n.id)}
                      className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-2.5 py-1 text-xs font-medium text-white dark:text-zinc-900 cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

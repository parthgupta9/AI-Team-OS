"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { io } from "socket.io-client";
import { clearAccessToken, getAccessToken } from "@/lib/auth-storage";
import { logoutUser } from "@/services/auth.service";
import { listNotifications } from "@/services/notification.service";
import type { PublicUser, WorkspaceSummary } from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface AppShellProps {
  user: PublicUser;
  workspaces: WorkspaceSummary[];
  activeWorkspaceId?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AppShell({
  user,
  workspaces,
  activeWorkspaceId,
  title,
  subtitle,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const selectedWorkspaceId = activeWorkspaceId ?? workspaces[0]?.id;

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    let active = true;
    void listNotifications(token)
      .then((res) => {
        if (active) setUnreadCount(res.data.unreadCount);
      })
      .catch(() => {
        // Ignore badge fetch errors when offline
      });

    const socket = io(API_BASE_URL, { auth: { token } });
    socket.on("notification:new", () => {
      if (active) setUnreadCount((count) => count + 1);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [pathname]);

  async function handleSignOut() {
    setSigningOut(true);
    const token = getAccessToken();

    try {
      if (token) {
        await logoutUser(token);
      }
    } catch {
      // Clear local session even if token is already expired or server is unreachable
    } finally {
      clearAccessToken();
      router.push("/login");
    }
  }

  const navLinkClass = (active: boolean) =>
    `flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 p-4 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-semibold tracking-tight text-sm"
          >
            <span className="h-7 w-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 inline-flex items-center justify-center text-xs font-bold">
              AI
            </span>
            <span>AI Team OS</span>
          </Link>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="workspace-switcher"
            className="block px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
          >
            Workspace
          </label>
          {workspaces.length > 0 ? (
            <select
              id="workspace-switcher"
              value={selectedWorkspaceId ?? ""}
              onChange={(e) => {
                if (e.target.value) {
                  setMobileOpen(false);
                  router.push(`/workspaces/${e.target.value}`);
                }
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs font-medium"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.organization.name} / {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          ) : (
            <p className="px-1 text-xs text-zinc-500">No workspace yet</p>
          )}
        </div>

        <nav className="space-y-1">
          <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Core
          </p>
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass(pathname === "/dashboard")}
          >
            <span>Dashboard</span>
          </Link>

          <Link
            href="/notifications"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass(pathname === "/notifications")}
          >
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>

          {selectedWorkspaceId && (
            <>
              <p className="px-2 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Workspace
              </p>
              <Link
                href={`/workspaces/${selectedWorkspaceId}/projects`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.includes("/projects"))}
              >
                <span>Projects &amp; Kanban</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}/messaging`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.includes("/messaging"))}
              >
                <span>Team Messaging</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}/documents`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.includes("/documents"))}
              >
                <span>Docs &amp; Knowledge</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}/meetings`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.includes("/meetings"))}
              >
                <span>Meetings</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}/ai`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.endsWith("/ai"))}
              >
                <span>AI Assistant</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}/workflows`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(pathname.includes("/workflows"))}
              >
                <span>Agents &amp; Workflows</span>
              </Link>

              <Link
                href={`/workspaces/${selectedWorkspaceId}`}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(
                  pathname === `/workspaces/${selectedWorkspaceId}`,
                )}
              >
                <span>Team &amp; Settings</span>
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 mt-6 space-y-3">
        <div className="px-1">
          <p className="text-xs font-medium truncate">{user.name}</p>
          <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100">
      <aside className="hidden md:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs font-medium"
            >
              Menu
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-zinc-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <Link
            href="/"
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 shrink-0"
          >
            Home
          </Link>
        </header>

        <main className="flex-1 p-6 md:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

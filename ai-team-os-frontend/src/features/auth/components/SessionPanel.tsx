"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { clearAccessToken, getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import { listWorkspaces } from "@/services/workspace.service";
import { WorkspaceHub } from "@/features/workspace/components/WorkspaceHub";
import type { PublicUser, WorkspaceSummary } from "@/types/api";

type SessionState =
  | { status: "loading" }
  | { status: "unauthenticated"; reason: string }
  | {
      status: "authenticated";
      user: PublicUser;
      workspaces: WorkspaceSummary[];
    };

export function SessionPanel() {
  const [session, setSession] = useState<SessionState>({ status: "loading" });

  async function refreshWorkspaces() {
    const token = getAccessToken();
    if (!token) return;
    const wsRes = await listWorkspaces(token);
    setSession((prev) =>
      prev.status === "authenticated"
        ? { ...prev, workspaces: wsRes.data.workspaces }
        : prev,
    );
  }

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setSession({
            status: "unauthenticated",
            reason: "Please sign in to open your workspace dashboard.",
          });
        }
      });
      return () => {
        active = false;
      };
    }

    void Promise.all([getCurrentUser(token), listWorkspaces(token)])
      .then(([meRes, wsRes]) => {
        if (!active) return;
        setSession({
          status: "authenticated",
          user: meRes.data.user,
          workspaces: wsRes.data.workspaces,
        });
      })
      .catch(() => {
        if (!active) return;
        clearAccessToken();
        setSession({
          status: "unauthenticated",
          reason: "Your session expired or was revoked. Please sign in again.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  if (session.status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading your workspace...
      </div>
    );
  }

  if (session.status === "unauthenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black px-6">
        <div className="max-w-md w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 text-center">
          <h1 className="text-lg font-semibold">Sign in required</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {session.reason}
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link
              href="/login"
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const orgCount = new Set(session.workspaces.map((w) => w.organizationId)).size;

  return (
    <AppShell
      user={session.user}
      workspaces={session.workspaces}
      title="Dashboard"
      subtitle={`Signed in as ${session.user.name}`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Organizations</p>
            <p className="mt-1 text-2xl font-semibold">{orgCount}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Workspaces</p>
            <p className="mt-1 text-2xl font-semibold">
              {session.workspaces.length}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Session</p>
            <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              JWT Active
            </p>
          </div>
        </div>

        <WorkspaceHub
          workspaces={session.workspaces}
          onChanged={() => void refreshWorkspaces()}
        />
      </div>
    </AppShell>
  );
}

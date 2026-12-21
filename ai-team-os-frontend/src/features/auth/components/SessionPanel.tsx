"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAccessToken, getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser, logoutUser } from "@/services/auth.service";
import type { PublicUser } from "@/types/api";

type SessionState =
  | { status: "loading" }
  | { status: "unauthenticated"; reason: string }
  | { status: "authenticated"; user: PublicUser };

export function SessionPanel() {
  const router = useRouter();
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setSession({
            status: "unauthenticated",
            reason: "No access token found. Please sign in first.",
          });
        }
      });
      return () => {
        active = false;
      };
    }

    void getCurrentUser(token)
      .then((response) => {
        if (!active) return;
        setSession({ status: "authenticated", user: response.data.user });
      })
      .catch(() => {
        if (!active) return;
        clearAccessToken();
        setSession({
          status: "unauthenticated",
          reason: "Your session is invalid or expired. Please sign in again.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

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

  if (session.status === "loading") {
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 text-sm text-zinc-500">
        Verifying your session with <code className="font-mono">/api/v1/auth/me</code>...
      </div>
    );
  }

  if (session.status === "unauthenticated") {
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {session.reason}
        </p>
        <div className="flex gap-3">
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
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium">
            JWT Verified via /api/v1/auth/me
          </span>
          <h2 className="mt-2 text-xl font-semibold">{session.user.name}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {session.user.email}
          </p>
        </div>

        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>

      <dl className="grid gap-2 border-t border-zinc-200 dark:border-zinc-800 pt-4 text-xs text-zinc-500">
        <div className="flex justify-between gap-4">
          <dt>User ID</dt>
          <dd className="font-mono text-zinc-800 dark:text-zinc-200">
            {session.user.id}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Joined</dt>
          <dd className="text-zinc-800 dark:text-zinc-200">
            {new Date(session.user.createdAt).toLocaleString()}
          </dd>
        </div>
      </dl>
    </div>
  );
}

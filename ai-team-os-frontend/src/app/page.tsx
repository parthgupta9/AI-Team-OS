import Link from "next/link";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";

export default function HomePage() {
  return (
    <main className="flex-1 bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100">
      <div className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <div className="space-y-3">
          <span className="inline-block rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            AI Team OS · Dev Workbench
          </span>
          <h1 className="text-4xl font-semibold tracking-tight">
            One unified workspace for tasks, chat, docs, and AI agents.
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400">
            Frontend and backend are wired together incrementally as each
            milestone is built and verified.
          </p>
        </div>

        <SystemStatusBadge />

        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/register"
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
          >
            <h2 className="font-medium text-base">Create Account</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Test{" "}
              <code className="font-mono text-xs">
                POST /api/v1/auth/register
              </code>
            </p>
          </Link>

          <Link
            href="/login"
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
          >
            <h2 className="font-medium text-base">Sign In</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Test{" "}
              <code className="font-mono text-xs">POST /api/v1/auth/login</code>
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
          >
            <h2 className="font-medium text-base">Session Check</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Verify{" "}
              <code className="font-mono text-xs">GET /api/v1/auth/me</code>
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}

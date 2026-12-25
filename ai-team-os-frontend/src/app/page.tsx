import Link from "next/link";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";

const PLATFORM_PILLARS = [
  {
    title: "Organizations & Workspaces",
    status: "Live",
    description:
      "Multi-tenant organizations, isolated workspaces, email invitations, and 5-tier RBAC (Owner to Guest).",
    href: "/dashboard",
  },
  {
    title: "Projects & Kanban",
    status: "Live",
    description:
      "5-column Kanban boards, task assignments, priorities, comments, and automatic activity history.",
    href: "/dashboard",
  },
  {
    title: "Real-Time Messaging",
    status: "Live",
    description:
      "Socket.IO workspace channels, direct messages, typing indicators, presence, and read receipts.",
    href: "/dashboard",
  },
  {
    title: "Knowledge & RAG",
    status: "Live",
    description:
      "Workspace knowledge docs, semantic chunking, similarity search, and citation-grounded Q&A.",
    href: "/dashboard",
  },
  {
    title: "Meetings & Summaries",
    status: "Live",
    description:
      "Scheduled meeting rooms with notes, AI summaries, and automatic action-item extraction.",
    href: "/dashboard",
  },
  {
    title: "AI Agents & Workflows",
    status: "Live",
    description:
      "Workspace-aware AI assistant, human-in-the-loop agents, and event-driven workflow automations.",
    href: "/dashboard",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="h-8 w-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 inline-flex items-center justify-center text-xs font-bold">
              AI
            </span>
            <span>AI Team OS</span>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-16 md:py-20 space-y-10">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              AI-Native Team Operating System
            </span>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.12]">
              Projects, chat, docs, meetings, and AI agents in one workspace.
            </h1>
            <p className="text-base md:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Replace fragmented workplace tools with a single multi-tenant
              platform where AI agents understand your team context and automate
              workflows safely.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/register"
                className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-5 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                Create free account
              </Link>
              <Link
                href="/dashboard"
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-5 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Open workspace app
              </Link>
            </div>
          </div>

          <SystemStatusBadge />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">
                Platform Modules
              </h2>
              <span className="text-xs text-zinc-500">
                Core MVP complete · All modules live
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PLATFORM_PILLARS.map((pillar) => {
                const isLive = pillar.status === "Live";
                const card = (
                  <div className="h-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2.5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-sm">{pillar.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                          isLive
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {pillar.status}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );

                return pillar.href ? (
                  <Link key={pillar.title} href={pillar.href} className="block">
                    {card}
                  </Link>
                ) : (
                  <div key={pillar.title}>{card}</div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

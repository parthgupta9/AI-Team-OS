import Link from "next/link";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";

const PLATFORM_PILLARS = [
  {
    icon: "🏢",
    title: "Organizations & RBAC",
    description:
      "Multi-tenant orgs, isolated workspaces, SMTP email invites, and 5-tier permissions from Owner to Guest.",
    href: "/dashboard",
    tag: "Multi-tenant",
  },
  {
    icon: "📋",
    title: "Projects & Kanban",
    description:
      "5-column task boards with priorities, assignees, comments, and complete audit activity timelines.",
    href: "/dashboard",
    tag: "Jira-style",
  },
  {
    icon: "💬",
    title: "Real-Time Messaging",
    description:
      "Public & private channels, deduplicated DMs, typing indicators, live presence dots, and read receipts.",
    href: "/dashboard",
    tag: "Socket.IO",
  },
  {
    icon: "📚",
    title: "Docs & RAG Search",
    description:
      "Store team runbooks & specs, chunk and embed them automatically, and ask questions with exact citations.",
    href: "/dashboard",
    tag: "Gemini RAG",
  },
  {
    icon: "🎙️",
    title: "Meetings & AI Notes",
    description:
      "Create meeting rooms, paste discussion notes, and generate concise AI summaries with action items.",
    href: "/dashboard",
    tag: "AI Notes",
  },
  {
    icon: "🤖",
    title: "Agents & Workflows",
    description:
      "Plan sprints with human-in-the-loop AI agents and trigger automated review checklists when tasks move.",
    href: "/dashboard",
    tag: "Automation",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create your workspace",
    desc: "Sign up, launch an organization, and invite teammates straight to their inbox via Mailpit / SMTP.",
  },
  {
    step: "02",
    title: "Manage projects, chat & docs",
    desc: "Track tasks on Kanban boards, collaborate in real-time channels, and index internal knowledge docs.",
  },
  {
    step: "03",
    title: "Let Gemini AI assist you",
    desc: "Ask the AI Assistant about live tasks, query docs with RAG citations, and run approval-gated agents.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white inline-flex items-center justify-center text-xs font-bold shadow-sm">
              AI
            </span>
            <span className="text-[15px]">AI Team OS</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-400">
            <a href="#modules" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Modules
            </a>
            <a href="#how-it-works" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              How it works
            </a>
            <Link href="/dashboard" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-xs"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-zinc-200/70 dark:border-zinc-800/70">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)]" />
          <div className="relative mx-auto max-w-6xl px-6 py-16 md:py-24 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Powered by Fastify, Next.js &amp; Google Gemini
              </div>

              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.1]">
                One operating system for{" "}
                <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
                  teams &amp; AI agents
                </span>
                .
              </h1>

              <p className="text-base md:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                Bring projects, real-time chat, knowledge docs, meeting
                summaries, and workflow automation into a single fast,
                multi-tenant workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-3 text-sm font-medium text-white transition-colors shadow-sm"
                >
                  Create free workspace →
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-5 py-3 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Open app
                </Link>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-xl shadow-zinc-900/5 dark:shadow-black/40 overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 bg-zinc-50/80 dark:bg-zinc-950/60">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">
                    acme / engineering
                  </span>
                </div>

                <div className="p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-1">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                        Kanban
                      </span>
                      <p className="font-medium text-sm">Ship auth flow</p>
                      <span className="inline-block rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-medium">
                        IN_REVIEW
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-1">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                        #general
                      </span>
                      <p className="text-zinc-600 dark:text-zinc-300">
                        &ldquo;RAG runbook indexed — ready for Q&amp;A!&rdquo;
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        3 online
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                        AI Assistant · Gemini
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        RAG + Tools
                      </span>
                    </div>
                    <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      Found <strong>1 task</strong> in review and{" "}
                      <strong>2 cited runbook excerpts</strong>. Auto-checklist
                      workflow triggered.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Status */}
        <section className="mx-auto max-w-6xl px-6 py-8">
          <SystemStatusBadge />
        </section>

        {/* Modules Grid */}
        <section id="modules" className="mx-auto max-w-6xl px-6 py-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight">
                Everything your team needs, unified
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Six integrated modules sharing one workspace, permission model,
                and AI context layer.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-3 py-1 text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              All 6 modules live
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_PILLARS.map((pillar) => (
              <Link key={pillar.title} href={pillar.href} className="group block">
                <div className="h-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 space-y-3 hover:border-indigo-500/40 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xl" aria-hidden="true">
                      {pillar.icon}
                    </span>
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      {pillar.tag}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-6 py-14 space-y-6"
        >
          <h2 className="text-2xl font-semibold tracking-tight">
            How it works
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-6 space-y-2"
              >
                <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  STEP {item.step}
                </span>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6">
        <div className="mx-auto max-w-6xl px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <span>AI Team OS · Modular Monolith</span>
          <span>Fastify · Prisma · PostgreSQL · Redis · Next.js · Gemini</span>
        </div>
      </footer>
    </div>
  );
}

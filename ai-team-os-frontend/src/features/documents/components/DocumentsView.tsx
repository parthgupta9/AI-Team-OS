"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createDocument,
  listDocuments,
  queryDocumentsRag,
} from "@/services/platform.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type {
  DocumentItem,
  PublicUser,
  RagCitationItem,
  WorkspaceSummary,
} from "@/types/api";

export function DocumentsView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const [ragQuery, setRagQuery] = useState("");
  const [ragAnswer, setRagAnswer] = useState<string | null>(null);
  const [citations, setCitations] = useState<RagCitationItem[]>([]);
  const [querying, setQuerying] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to access Docs & Knowledge.");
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
      listDocuments(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, docsRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setDocuments(docsRes.data.documents);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load documents.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleCreateDoc(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setSaving(true);
    setErrorMessage(null);
    try {
      await createDocument(token, workspaceId, { title, content });
      setTitle("");
      setContent("");
      const docsRes = await listDocuments(token, workspaceId);
      setDocuments(docsRes.data.documents);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError ? error.message : "Failed to save doc",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRagQuery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !ragQuery.trim()) return;

    setQuerying(true);
    setErrorMessage(null);
    try {
      const res = await queryDocumentsRag(token, workspaceId, ragQuery.trim());
      setRagAnswer(res.data.answer);
      setCitations(res.data.citations);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError ? error.message : "RAG query failed",
      );
    } finally {
      setQuerying(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading Docs &amp; Knowledge...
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

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      activeWorkspaceId={workspace.id}
      title="Docs & Knowledge (RAG)"
      subtitle={`${workspace.organization.name} · ${workspace.name}`}
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-5 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
              How Docs &amp; RAG Help Your Team
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Save company runbooks, onboarding guides, or specs on the right.
              We split them into searchable chunks with embeddings. When you ask
              a question below, Gemini retrieves the most relevant chunks and
              answers strictly from your team&apos;s documents with numbered
              citations.
            </p>
          </div>
          {workspace.role !== "GUEST" && documents.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setTitle("Deployment & Local Dev Runbook");
                setContent(
                  "AI Team OS runs PostgreSQL 16 on port 5432, Redis 7 on port 6379, MinIO S3 on port 9000 (console 9001), and Mailpit SMTP on port 1025 (web inbox http://localhost:8025).\n\nWorkspace invitations are emailed automatically via Mailpit in development and contain a direct /dashboard?invite=<token> link.",
                );
              }}
              className="rounded-lg border border-indigo-500/30 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
            >
              Fill sample doc
            </button>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
          <h2 className="font-semibold text-base">
            Ask Knowledge Base (RAG Search + Citations)
          </h2>
          <form onSubmit={(e) => void handleRagQuery(e)} className="flex gap-3">
            <input
              type="text"
              required
              value={ragQuery}
              onChange={(e) => setRagQuery(e.target.value)}
              placeholder="Ask a question across your workspace documents..."
              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={querying}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 cursor-pointer"
            >
              {querying ? "Searching..." : "Ask RAG"}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {[
              "Where can I view invitation emails?",
              "Which port does PostgreSQL run on?",
              "Summarize our key workspace guidelines",
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setRagQuery(sample)}
                className="rounded-full border border-zinc-200 dark:border-zinc-800 px-3 py-1 text-[11px] text-zinc-600 dark:text-zinc-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {ragAnswer && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 space-y-3">
              <p className="text-sm whitespace-pre-wrap">{ragAnswer}</p>
              {citations.length > 0 && (
                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Sources
                  </p>
                  {citations.map((c, i) => (
                    <p key={`${c.documentId}-${c.chunkIndex}`} className="text-xs text-zinc-600 dark:text-zinc-400">
                      [{i + 1}] <strong>{c.documentTitle}</strong> (score {c.score})
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="font-semibold text-base">
              Workspace Documents ({documents.length})
            </h2>
            {documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No documents yet. Add a doc to index it into semantic chunks.
              </div>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm">{doc.title}</h3>
                    <span className="text-[11px] text-zinc-500">
                      {doc._count?.chunks ?? 0} chunks
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap line-clamp-4">
                    {doc.content}
                  </p>
                </div>
              ))
            )}
          </div>

          {workspace.role !== "GUEST" && (
            <form
              onSubmit={(e) => void handleCreateDoc(e)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 h-fit"
            >
              <h2 className="font-semibold text-base">New Knowledge Doc</h2>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Deployment Runbook"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Content
                </label>
                <textarea
                  rows={6}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write documentation, architecture decisions, or team policies..."
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Indexing..." : "Save & index"}
              </button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}

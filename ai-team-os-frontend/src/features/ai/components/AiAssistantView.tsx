"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createAiConversation,
  getAiConversation,
  listAiConversations,
  sendAiMessage,
} from "@/services/platform.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type {
  AiConversationItem,
  AiMessageItem,
  PublicUser,
  WorkspaceSummary,
} from "@/types/api";

export function AiAssistantView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [conversations, setConversations] = useState<AiConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to use AI Assistant.");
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
      listAiConversations(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, convRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setConversations(convRes.data.conversations);
        if (convRes.data.conversations.length > 0) {
          setActiveConvId(convRes.data.conversations[0].id);
        }
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load AI Assistant.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !activeConvId) return;

    let active = true;
    void getAiConversation(token, workspaceId, activeConvId).then((res) => {
      if (!active) return;
      setMessages(res.data.conversation.messages);
    });

    return () => {
      active = false;
    };
  }, [workspaceId, activeConvId]);

  async function handleNewConversation() {
    const token = getAccessToken();
    if (!token) return;

    const res = await createAiConversation(
      token,
      workspaceId,
      `Session ${new Date().toLocaleTimeString()}`,
    );
    const listRes = await listAiConversations(token, workspaceId);
    setConversations(listRes.data.conversations);
    setActiveConvId(res.data.conversation.id);
    setMessages([]);
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !prompt.trim()) return;

    setSending(true);
    setErrorMessage(null);

    try {
      let convId = activeConvId;
      if (!convId) {
        const created = await createAiConversation(
          token,
          workspaceId,
          prompt.trim().slice(0, 40),
        );
        convId = created.data.conversation.id;
        setActiveConvId(convId);
        const listRes = await listAiConversations(token, workspaceId);
        setConversations(listRes.data.conversations);
      }

      const res = await sendAiMessage(
        token,
        workspaceId,
        convId,
        prompt.trim(),
      );
      setPrompt("");
      setMessages((prev) => [
        ...prev,
        res.data.userMessage,
        res.data.assistantMessage,
      ]);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to send AI prompt",
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading AI Assistant...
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
      title="AI Assistant"
      subtitle="Workspace-aware assistant with tool calling & RAG context"
    >
      <div className="grid gap-4 md:grid-cols-12 min-h-[540px]">
        <div className="md:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
          <button
            type="button"
            onClick={() => void handleNewConversation()}
            className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-zinc-900 cursor-pointer"
          >
            + New AI Conversation
          </button>

          <div className="space-y-1">
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveConvId(c.id)}
                className={`w-full text-left rounded-lg px-3 py-2 text-xs truncate cursor-pointer ${
                  activeConvId === c.id
                    ? "bg-zinc-100 dark:bg-zinc-900 font-semibold"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
          <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[420px]">
            {messages.length === 0 ? (
              <div className="py-8 max-w-md mx-auto text-center space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold">
                    Your workspace-aware AI copilot
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Unlike a generic chatbot, this assistant automatically reads
                    your live <strong>projects, tasks, channels</strong>, and{" "}
                    <strong>indexed knowledge docs</strong> before answering
                    with Gemini.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    "Summarize our active projects and tasks",
                    "What are our highest priority tasks right now?",
                    "Search our docs for deployment or email setup",
                  ].map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => setPrompt(starter)}
                      className="rounded-full border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3.5 text-sm space-y-1.5 ${
                    m.role === "user"
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 ml-8"
                      : "bg-zinc-100 dark:bg-zinc-900 mr-8"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.toolCalls && m.toolCalls.length > 0 && (
                    <div className="pt-1 text-[11px] opacity-75">
                      Tools used:{" "}
                      {m.toolCalls.map((t) => t.tool).join(", ")}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => void handleSend(e)}
            className="border-t border-zinc-200 dark:border-zinc-800 p-4 flex gap-2"
          >
            <input
              type="text"
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Summarize current workspace tasks..."
              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              {sending ? "Thinking..." : "Ask"}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

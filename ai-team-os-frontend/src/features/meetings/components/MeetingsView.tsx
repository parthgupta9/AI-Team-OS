"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createMeeting,
  listMeetings,
  summarizeMeeting,
} from "@/services/platform.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type { MeetingItem, PublicUser, WorkspaceSummary } from "@/types/api";

export function MeetingsView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to view meetings.");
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
      listMeetings(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, meetRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setMeetings(meetRes.data.meetings);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load meetings.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleCreateMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreating(true);
    setErrorMessage(null);
    try {
      await createMeeting(token, workspaceId, {
        title,
        notes: notes.trim() || undefined,
      });
      setTitle("");
      setNotes("");
      const res = await listMeetings(token, workspaceId);
      setMeetings(res.data.meetings);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create meeting",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleSummarize(meetingId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await summarizeMeeting(token, workspaceId, meetingId);
      const res = await listMeetings(token, workspaceId);
      setMeetings(res.data.meetings);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to summarize meeting",
      );
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading Meetings...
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
      title="Meetings & AI Notes"
      subtitle={`${workspace.organization.name} · ${workspace.name}`}
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-semibold text-base">
              Workspace Meetings ({meetings.length})
            </h2>
            {meetings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No meetings yet. Create a meeting room and capture notes for AI
                action-item extraction.
              </div>
            ) : (
              meetings.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm">{m.title}</h3>
                      <p className="text-[11px] font-mono text-zinc-500">
                        Room: {m.roomName} · {m.status}
                      </p>
                    </div>
                    {m.notes && workspace.role !== "GUEST" && (
                      <button
                        type="button"
                        onClick={() => void handleSummarize(m.id)}
                        className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                      >
                        AI Summarize
                      </button>
                    )}
                  </div>

                  {m.notes && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                      {m.notes}
                    </p>
                  )}

                  {m.aiSummary && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1.5 text-xs">
                      <p className="font-semibold text-emerald-800 dark:text-emerald-200">
                        AI Summary
                      </p>
                      <p>{m.aiSummary}</p>
                      {m.actionItems.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5 pt-1">
                          {m.actionItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {workspace.role !== "GUEST" && (
            <form
              onSubmit={(e) => void handleCreateMeeting(e)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 h-fit"
            >
              <h2 className="font-semibold text-base">Schedule Meeting</h2>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Weekly Sprint Sync"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Meeting Notes (optional)
                </label>
                <textarea
                  rows={5}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="- Review Kanban board&#10;- Action: Ship auth tests"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                {creating ? "Creating..." : "Create meeting"}
              </button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import "@livekit/components-styles";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createMeeting,
  getMeetingJoinToken,
  listMeetings,
  summarizeMeeting,
  updateMeeting,
} from "@/services/platform.service";
import { createTask, listProjects } from "@/services/project.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type {
  MeetingItem,
  ProjectItem,
  PublicUser,
  WorkspaceSummary,
} from "@/types/api";

export function MeetingsView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const [activeCall, setActiveCall] = useState<{
    meetingId: string;
    title: string;
    token: string;
    serverUrl: string;
  } | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  async function refreshMeetings(token: string) {
    const res = await listMeetings(token, workspaceId);
    setMeetings(res.data.meetings);
  }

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
      listProjects(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, meetRes, projRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setMeetings(meetRes.data.meetings);
        setProjects(projRes.data.projects);
        if (projRes.data.projects.length > 0) {
          setSelectedProjectId(projRes.data.projects[0].id);
        }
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
    setInfoMessage(null);
    try {
      await createMeeting(token, workspaceId, {
        title,
        notes: notes.trim() || undefined,
      });
      setTitle("");
      setNotes("");
      await refreshMeetings(token);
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

  async function handleJoinCall(meeting: MeetingItem) {
    const token = getAccessToken();
    if (!token) return;

    setJoiningId(meeting.id);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await getMeetingJoinToken(token, workspaceId, meeting.id);
      setActiveCall({
        meetingId: meeting.id,
        title: meeting.title,
        token: res.data.token,
        serverUrl: res.data.serverUrl,
      });
      setEditingId(meeting.id);
      setEditingNotes(meeting.notes ?? "");
      await refreshMeetings(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to join LiveKit meeting",
      );
    } finally {
      setJoiningId(null);
    }
  }

  async function handleSaveNotes(meetingId: string) {
    const token = getAccessToken();
    if (!token) return;

    setSavingNotes(true);
    setErrorMessage(null);
    try {
      await updateMeeting(token, workspaceId, meetingId, {
        notes: editingNotes,
      });
      setEditingId(null);
      await refreshMeetings(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to save meeting notes",
      );
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleEndMeeting(meetingId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await updateMeeting(token, workspaceId, meetingId, { status: "ENDED" });
      if (activeCall?.meetingId === meetingId) {
        setActiveCall(null);
      }
      await refreshMeetings(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to end meeting",
      );
    }
  }

  async function handleSummarize(meetingId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await summarizeMeeting(token, workspaceId, meetingId);
      await refreshMeetings(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to summarize meeting",
      );
    }
  }

  async function handleConvertActionToTask(actionText: string) {
    const token = getAccessToken();
    if (!token || !selectedProjectId) return;

    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await createTask(token, workspaceId, selectedProjectId, {
        title: actionText.slice(0, 180),
        status: "TODO",
        priority: "MEDIUM",
      });
      setInfoMessage(`Created Kanban task: "${actionText.slice(0, 60)}"`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create task from action item",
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

  const canEdit = workspace.role !== "GUEST";

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      activeWorkspaceId={workspace.id}
      title="Meetings & Live Rooms"
      subtitle={`${workspace.organization.name} · ${workspace.name}`}
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
            {infoMessage}
          </div>
        )}

        {activeCall && (
          <div className="rounded-2xl border border-indigo-500/30 bg-zinc-950 overflow-hidden shadow-lg">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 text-white">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-sm font-semibold">{activeCall.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveCall(null)}
                className="rounded-lg border border-zinc-700 px-3 py-1 text-xs hover:bg-zinc-800 cursor-pointer"
              >
                Leave Room
              </button>
            </div>
            <div data-lk-theme="default" className="h-[500px] w-full">
              <LiveKitRoom
                video={true}
                audio={true}
                token={activeCall.token}
                serverUrl={activeCall.serverUrl}
                onDisconnected={() => setActiveCall(null)}
                style={{ height: "100%" }}
              >
                <VideoConference />
              </LiveKitRoom>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-base">
                Workspace Meetings ({meetings.length})
              </h2>
              {projects.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-zinc-500">Target project for tasks:</span>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-1"
                  >
                    {projects.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        className="bg-white dark:bg-zinc-950"
                      >
                        {p.key} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {meetings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No meetings yet. Create a meeting room to start a LiveKit video
                call and capture notes.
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

                    <div className="flex flex-wrap items-center gap-2">
                      {m.status !== "ENDED" && (
                        <button
                          type="button"
                          disabled={joiningId === m.id}
                          onClick={() => void handleJoinCall(m)}
                          className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                        >
                          {joiningId === m.id ? "Joining..." : "Join Video Room"}
                        </button>
                      )}

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(editingId === m.id ? null : m.id);
                            setEditingNotes(m.notes ?? "");
                          }}
                          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                        >
                          {editingId === m.id ? "Cancel" : "Edit Notes"}
                        </button>
                      )}

                      {m.notes && canEdit && (
                        <button
                          type="button"
                          onClick={() => void handleSummarize(m.id)}
                          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                        >
                          AI Summarize
                        </button>
                      )}

                      {canEdit && m.status !== "ENDED" && (
                        <button
                          type="button"
                          onClick={() => void handleEndMeeting(m.id)}
                          className="rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          End
                        </button>
                      )}
                    </div>
                  </div>

                  {editingId === m.id ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={4}
                        value={editingNotes}
                        onChange={(e) => setEditingNotes(e.target.value)}
                        placeholder="Type live meeting notes or action items (- Review PR, - Ship feature)..."
                        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={savingNotes}
                        onClick={() => void handleSaveNotes(m.id)}
                        className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 cursor-pointer"
                      >
                        {savingNotes ? "Saving..." : "Save Notes"}
                      </button>
                    </div>
                  ) : (
                    m.notes && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                        {m.notes}
                      </p>
                    )
                  )}

                  {m.aiSummary && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2 text-xs">
                      <p className="font-semibold text-emerald-800 dark:text-emerald-200">
                        AI Summary
                      </p>
                      <p>{m.aiSummary}</p>
                      {m.actionItems.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {m.actionItems.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-center justify-between gap-2"
                            >
                              <span>• {item}</span>
                              {canEdit && selectedProjectId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleConvertActionToTask(item)
                                  }
                                  className="shrink-0 rounded border border-emerald-600/30 px-2 py-0.5 text-[10px] font-medium hover:bg-emerald-500/20 cursor-pointer"
                                >
                                  + Create Task
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {canEdit && (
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

"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  addTaskComment,
  createTask,
  deleteTask,
  getProject,
  getTaskDetails,
  listProjectTasks,
  updateTask,
} from "@/services/project.service";
import {
  getWorkspaceDetails,
  listWorkspaceMembers,
  listWorkspaces,
} from "@/services/workspace.service";
import type {
  ProjectItem,
  PublicUser,
  TaskDetailItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
  WorkspaceMemberItem,
  WorkspaceSummary,
} from "@/types/api";

const COLUMNS: Array<{ id: TaskStatus; label: string }> = [
  { id: "BACKLOG", label: "Backlog" },
  { id: "TODO", label: "To Do" },
  { id: "IN_PROGRESS", label: "In Progress" },
  { id: "IN_REVIEW", label: "In Review" },
  { id: "DONE", label: "Done" },
];

const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

function priorityBadgeClass(priority: TaskPriority): string {
  switch (priority) {
    case "URGENT":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    case "HIGH":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
    case "MEDIUM":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
    case "LOW":
      return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30";
  }
}

export function ProjectKanbanView({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newStatus, setNewStatus] = useState<TaskStatus>("TODO");
  const [newPriority, setNewPriority] = useState<TaskPriority>("MEDIUM");
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [creating, setCreating] = useState(false);

  const [selectedTask, setSelectedTask] = useState<TaskDetailItem | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commenting, setCommenting] = useState(false);

  const canEdit = workspace?.role !== "GUEST";
  const canDelete =
    workspace?.role === "OWNER" ||
    workspace?.role === "ADMIN" ||
    workspace?.role === "MANAGER";

  async function refreshTasks(token: string) {
    const res = await listProjectTasks(token, workspaceId, projectId);
    setTasks(res.data.tasks);
  }

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to view this project.");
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
      listWorkspaceMembers(token, workspaceId),
      getProject(token, workspaceId, projectId),
      listProjectTasks(token, workspaceId, projectId),
    ])
      .then(([meRes, allWsRes, wsRes, membersRes, projRes, tasksRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setMembers(membersRes.data.members);
        setProject(projRes.data.project);
        setTasks(tasksRes.data.tasks);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load project board.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId, projectId]);

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreating(true);
    setErrorMessage(null);

    try {
      await createTask(token, workspaceId, projectId, {
        title: newTitle,
        status: newStatus,
        priority: newPriority,
        assigneeId: newAssigneeId || null,
      });
      setNewTitle("");
      await refreshTasks(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create task",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleTaskUpdate(
    taskId: string,
    payload: {
      status?: TaskStatus;
      priority?: TaskPriority;
      assigneeId?: string | null;
    },
  ) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await updateTask(token, workspaceId, taskId, payload);
      await refreshTasks(token);
      if (selectedTask?.id === taskId) {
        const detail = await getTaskDetails(token, workspaceId, taskId);
        setSelectedTask(detail.data.task);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update task",
      );
    }
  }

  async function handleOpenTask(taskId: string) {
    const token = getAccessToken();
    if (!token) return;

    try {
      const detail = await getTaskDetails(token, workspaceId, taskId);
      setSelectedTask(detail.data.task);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to load task details",
      );
    }
  }

  async function handleAddComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !selectedTask || !commentText.trim()) return;

    setCommenting(true);
    try {
      await addTaskComment(token, workspaceId, selectedTask.id, commentText);
      setCommentText("");
      const detail = await getTaskDetails(token, workspaceId, selectedTask.id);
      setSelectedTask(detail.data.task);
      await refreshTasks(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to add comment",
      );
    } finally {
      setCommenting(false);
    }
  }

  async function handleDeleteTask(taskId: string) {
    const token = getAccessToken();
    if (!token) return;

    try {
      await deleteTask(token, workspaceId, taskId);
      setSelectedTask(null);
      await refreshTasks(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to delete task",
      );
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading Kanban board...
      </div>
    );
  }

  if (!workspace || !project || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black px-6">
        <div className="max-w-md w-full rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-3">
          <p className="text-sm text-rose-700 dark:text-rose-300">
            {errorMessage ?? "Project not found"}
          </p>
          <Link href={`/workspaces/${workspaceId}/projects`} className="text-sm underline">
            Back to projects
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
      title={`${project.key} · ${project.name}`}
      subtitle={project.description ?? `${workspace.name} Kanban board`}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/workspaces/${workspaceId}/projects`}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            ← All projects
          </Link>
          <span className="text-xs text-zinc-500">
            {tasks.length} total task{tasks.length === 1 ? "" : "s"}
          </span>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {canEdit && (
          <form
            onSubmit={(e) => void handleCreateTask(e)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 flex flex-wrap gap-3 items-center"
          >
            <input
              type="text"
              required
              minLength={2}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New task title..."
              className="flex-1 min-w-[220px] rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
            >
              {COLUMNS.map((col) => (
                <option
                  key={col.id}
                  value={col.id}
                  className="bg-white dark:bg-zinc-950"
                >
                  {col.label}
                </option>
              ))}
            </select>
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
            >
              {PRIORITIES.map((p) => (
                <option
                  key={p}
                  value={p}
                  className="bg-white dark:bg-zinc-950"
                >
                  {p}
                </option>
              ))}
            </select>
            <select
              value={newAssigneeId}
              onChange={(e) => setNewAssigneeId(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
            >
              <option value="" className="bg-white dark:bg-zinc-950">
                Unassigned
              </option>
              {members.map((m) => (
                <option
                  key={m.user.id}
                  value={m.user.id}
                  className="bg-white dark:bg-zinc-950"
                >
                  {m.user.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              {creating ? "Adding..." : "Add task"}
            </button>
          </form>
        )}

        <div className="grid gap-4 md:grid-cols-5 items-start">
          {COLUMNS.map((col) => {
            const columnTasks = tasks.filter((t) => t.status === col.id);

            return (
              <div
                key={col.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-900/40 p-3 space-y-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    {col.label}
                  </span>
                  <span className="rounded-full bg-zinc-200 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 space-y-2 shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => void handleOpenTask(task.id)}
                        className="text-left text-sm font-medium hover:underline cursor-pointer w-full"
                      >
                        {task.title}
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${priorityBadgeClass(task.priority)}`}
                        >
                          {task.priority}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {task.assignee ? task.assignee.name : "Unassigned"}
                        </span>
                      </div>

                      {canEdit && (
                        <select
                          aria-label={`Move ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            void handleTaskUpdate(task.id, {
                              status: e.target.value as TaskStatus,
                            })
                          }
                          className="w-full rounded border border-zinc-200 dark:border-zinc-800 bg-transparent px-2 py-1 text-[11px]"
                        >
                          {COLUMNS.map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              className="bg-white dark:bg-zinc-950"
                            >
                              {c.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-lg h-full overflow-y-auto bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-mono text-zinc-500">
                  {selectedTask.project.key}
                </span>
                <h2 className="text-lg font-semibold mt-0.5">
                  {selectedTask.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-zinc-500 mb-1">Status</label>
                <select
                  disabled={!canEdit}
                  value={selectedTask.status}
                  onChange={(e) =>
                    void handleTaskUpdate(selectedTask.id, {
                      status: e.target.value as TaskStatus,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1.5"
                >
                  {COLUMNS.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      className="bg-white dark:bg-zinc-950"
                    >
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Priority</label>
                <select
                  disabled={!canEdit}
                  value={selectedTask.priority}
                  onChange={(e) =>
                    void handleTaskUpdate(selectedTask.id, {
                      priority: e.target.value as TaskPriority,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1.5"
                >
                  {PRIORITIES.map((p) => (
                    <option
                      key={p}
                      value={p}
                      className="bg-white dark:bg-zinc-950"
                    >
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Assignee</label>
                <select
                  disabled={!canEdit}
                  value={selectedTask.assigneeId ?? ""}
                  onChange={(e) =>
                    void handleTaskUpdate(selectedTask.id, {
                      assigneeId: e.target.value || null,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1.5"
                >
                  <option value="" className="bg-white dark:bg-zinc-950">
                    Unassigned
                  </option>
                  {members.map((m) => (
                    <option
                      key={m.user.id}
                      value={m.user.id}
                      className="bg-white dark:bg-zinc-950"
                    >
                      {m.user.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {canDelete && (
              <button
                type="button"
                onClick={() => void handleDeleteTask(selectedTask.id)}
                className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                Delete task
              </button>
            )}

            <div className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
              <h3 className="text-sm font-semibold">
                Comments ({selectedTask.comments.length})
              </h3>
              <div className="space-y-2.5">
                {selectedTask.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-xs space-y-1"
                  >
                    <div className="flex justify-between text-zinc-500">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {c.author.name}
                      </span>
                      <span>{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {c.content}
                    </p>
                  </div>
                ))}
              </div>

              {canEdit && (
                <form
                  onSubmit={(e) => void handleAddComment(e)}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    required
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={commenting}
                    className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-zinc-900 cursor-pointer"
                  >
                    Post
                  </button>
                </form>
              )}
            </div>

            <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-4">
              <h3 className="text-sm font-semibold">Activity</h3>
              <ul className="space-y-1.5 text-xs text-zinc-500">
                {selectedTask.activities.map((a) => (
                  <li key={a.id} className="flex justify-between gap-2">
                    <span>
                      <strong className="text-zinc-700 dark:text-zinc-300">
                        {a.actor.name}
                      </strong>{" "}
                      {a.action.toLowerCase().replace(/_/g, " ")}
                    </span>
                    <span>{new Date(a.createdAt).toLocaleTimeString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

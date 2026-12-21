"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import { createProject, listProjects } from "@/services/project.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type { ProjectItem, PublicUser, WorkspaceSummary } from "@/types/api";

export function ProjectsListView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const canCreate = workspace?.role !== "GUEST";

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to view projects.");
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
      listProjects(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, projRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setProjects(projRes.data.projects);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load projects.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreating(true);
    setErrorMessage(null);

    try {
      await createProject(token, workspaceId, {
        name,
        key: key.toUpperCase(),
        description: description.trim() || undefined,
      });
      setName("");
      setKey("");
      setDescription("");
      const projRes = await listProjects(token, workspaceId);
      setProjects(projRes.data.projects);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create project",
      );
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading projects...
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
      title="Projects"
      subtitle={`${workspace.organization.name} · ${workspace.name}`}
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Workspace Projects</h2>
              <span className="text-xs text-zinc-500">
                {projects.length} project{projects.length === 1 ? "" : "s"}
              </span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
                No projects yet. Create your first project to open a Kanban board.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/workspaces/${workspaceId}/projects/${project.id}`}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 text-xs font-mono font-semibold">
                        {project.key}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {project._count?.tasks ?? 0} tasks
                      </span>
                    </div>
                    <h3 className="font-semibold text-base">{project.name}</h3>
                    {project.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {canCreate && (
            <form
              onSubmit={(e) => void handleCreateProject(e)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 h-fit"
            >
              <h2 className="font-semibold text-base">New Project</h2>
              <div>
                <label
                  htmlFor="projName"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Project name
                </label>
                <input
                  id="projName"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Core Platform"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="projKey"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Project key (e.g. CORE)
                </label>
                <input
                  id="projKey"
                  type="text"
                  required
                  minLength={2}
                  maxLength={10}
                  value={key}
                  onChange={(e) => setKey(e.target.value.toUpperCase())}
                  placeholder="CORE"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label
                  htmlFor="projDesc"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Description (optional)
                </label>
                <textarea
                  id="projDesc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="API, auth, and workspace infrastructure"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                {creating ? "Creating..." : "Create project"}
              </button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}

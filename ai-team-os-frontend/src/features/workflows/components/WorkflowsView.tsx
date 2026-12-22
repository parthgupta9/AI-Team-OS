"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  approveAgentRun,
  createWorkflow,
  listAgentRuns,
  listWorkflowExecutions,
  listWorkflows,
  runWorkspaceAgent,
  triggerWorkflow,
} from "@/services/platform.service";
import { getWorkspaceDetails, listWorkspaces } from "@/services/workspace.service";
import type {
  AgentRunItem,
  PublicUser,
  WorkflowExecutionItem,
  WorkflowItem,
  WorkspaceSummary,
} from "@/types/api";

export function WorkflowsView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [runs, setRuns] = useState<AgentRunItem[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [executions, setExecutions] = useState<WorkflowExecutionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [agentType, setAgentType] = useState<
    "TASK_PLANNER" | "PROJECT_MANAGER" | "RESEARCH_AGENT"
  >("TASK_PLANNER");
  const [goal, setGoal] = useState("");
  const [runningAgent, setRunningAgent] = useState(false);

  const [wfName, setWfName] = useState("");
  const [wfTrigger, setWfTrigger] = useState<
    "TASK_MOVED_TO_REVIEW" | "TASK_CREATED" | "MANUAL"
  >("TASK_MOVED_TO_REVIEW");
  const [wfAction, setWfAction] = useState<
    "AI_REVIEW_CHECKLIST" | "NOTIFY_OWNER" | "SYSTEM_LOG"
  >("AI_REVIEW_CHECKLIST");
  const [creatingWf, setCreatingWf] = useState(false);

  async function refreshAll(token: string) {
    const [runsRes, wfRes, execRes] = await Promise.all([
      listAgentRuns(token, workspaceId),
      listWorkflows(token, workspaceId),
      listWorkflowExecutions(token, workspaceId),
    ]);
    setRuns(runsRes.data.runs);
    setWorkflows(wfRes.data.workflows);
    setExecutions(execRes.data.executions);
  }

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to access Agents & Workflows.");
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
      listAgentRuns(token, workspaceId),
      listWorkflows(token, workspaceId),
      listWorkflowExecutions(token, workspaceId),
    ])
      .then(([meRes, allWsRes, wsRes, runsRes, wfRes, execRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setRuns(runsRes.data.runs);
        setWorkflows(wfRes.data.workflows);
        setExecutions(execRes.data.executions);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Unable to load Agents & Workflows.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleRunAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setRunningAgent(true);
    setErrorMessage(null);
    try {
      await runWorkspaceAgent(token, workspaceId, {
        agentType,
        goal,
        requireApproval: true,
      });
      setGoal("");
      await refreshAll(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError ? error.message : "Agent run failed",
      );
    } finally {
      setRunningAgent(false);
    }
  }

  async function handleApproveRun(runId: string) {
    const token = getAccessToken();
    if (!token) return;
    await approveAgentRun(token, workspaceId, runId);
    await refreshAll(token);
  }

  async function handleCreateWorkflow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreatingWf(true);
    setErrorMessage(null);
    try {
      await createWorkflow(token, workspaceId, {
        name: wfName,
        trigger: wfTrigger,
        action: wfAction,
      });
      setWfName("");
      await refreshAll(token);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to create workflow",
      );
    } finally {
      setCreatingWf(false);
    }
  }

  async function handleTrigger(workflowId: string) {
    const token = getAccessToken();
    if (!token) return;
    await triggerWorkflow(token, workspaceId, workflowId);
    await refreshAll(token);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading Agents &amp; Workflows...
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
      title="Agents & Workflow Automation"
      subtitle="Human-in-the-loop AI agents & event-driven workflows"
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
            <h2 className="font-semibold text-base">Run AI Agent</h2>
            <form
              onSubmit={(e) => void handleRunAgent(e)}
              className="space-y-3"
            >
              <select
                value={agentType}
                onChange={(e) =>
                  setAgentType(
                    e.target.value as
                      | "TASK_PLANNER"
                      | "PROJECT_MANAGER"
                      | "RESEARCH_AGENT",
                  )
                }
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
              >
                <option value="TASK_PLANNER" className="bg-white dark:bg-zinc-950">
                  Task Planning Agent (with Human Approval)
                </option>
                <option
                  value="PROJECT_MANAGER"
                  className="bg-white dark:bg-zinc-950"
                >
                  Project Manager Agent
                </option>
                <option
                  value="RESEARCH_AGENT"
                  className="bg-white dark:bg-zinc-950"
                >
                  Research Agent
                </option>
              </select>
              <input
                type="text"
                required
                minLength={4}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. Launch billing integration sprint"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={runningAgent}
                className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                {runningAgent ? "Running agent..." : "Run Agent"}
              </button>
            </form>

            <div className="space-y-2.5 pt-2">
              {runs.map((run) => (
                <div
                  key={run.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{run.agentType}</span>
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 text-[10px]">
                      {run.status}
                    </span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400">{run.goal}</p>
                  {run.status === "PENDING_APPROVAL" && (
                    <button
                      type="button"
                      onClick={() => void handleApproveRun(run.id)}
                      className="rounded-lg bg-emerald-600 text-white px-3 py-1 text-xs font-medium cursor-pointer"
                    >
                      Approve &amp; Create Tasks
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
            <h2 className="font-semibold text-base">Automated Workflows</h2>
            <form
              onSubmit={(e) => void handleCreateWorkflow(e)}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="PR Review Checklist Automation"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={wfTrigger}
                  onChange={(e) =>
                    setWfTrigger(
                      e.target.value as
                        | "TASK_MOVED_TO_REVIEW"
                        | "TASK_CREATED"
                        | "MANUAL",
                    )
                  }
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
                >
                  <option
                    value="TASK_MOVED_TO_REVIEW"
                    className="bg-white dark:bg-zinc-950"
                  >
                    On Task → In Review
                  </option>
                  <option
                    value="TASK_CREATED"
                    className="bg-white dark:bg-zinc-950"
                  >
                    On Task Created
                  </option>
                  <option
                    value="MANUAL"
                    className="bg-white dark:bg-zinc-950"
                  >
                    Manual Trigger
                  </option>
                </select>
                <select
                  value={wfAction}
                  onChange={(e) =>
                    setWfAction(
                      e.target.value as
                        | "AI_REVIEW_CHECKLIST"
                        | "NOTIFY_OWNER"
                        | "SYSTEM_LOG",
                    )
                  }
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-2 text-xs"
                >
                  <option
                    value="AI_REVIEW_CHECKLIST"
                    className="bg-white dark:bg-zinc-950"
                  >
                    AI Review Checklist
                  </option>
                  <option
                    value="NOTIFY_OWNER"
                    className="bg-white dark:bg-zinc-950"
                  >
                    Notify Owner
                  </option>
                  <option
                    value="SYSTEM_LOG"
                    className="bg-white dark:bg-zinc-950"
                  >
                    System Log
                  </option>
                </select>
              </div>
              <button
                type="submit"
                disabled={creatingWf}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                {creatingWf ? "Creating..." : "Create workflow"}
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold">{wf.name}</p>
                    <p className="text-zinc-500">
                      {wf.trigger} → {wf.action} ({wf._count?.executions ?? 0}{" "}
                      runs)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleTrigger(wf.id)}
                    className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    Run
                  </button>
                </div>
              ))}
            </div>

            {executions.length > 0 && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Recent Executions
                </p>
                {executions.slice(0, 5).map((ex) => (
                  <p key={ex.id} className="text-xs text-zinc-600 dark:text-zinc-400">
                    <strong>{ex.workflow.name}</strong> · {ex.status}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

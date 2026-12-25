"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import {
  acceptWorkspaceInvitation,
  createOrganization,
} from "@/services/workspace.service";
import type { WorkspaceSummary } from "@/types/api";

interface WorkspaceHubProps {
  workspaces: WorkspaceSummary[];
  onChanged: () => void;
}

export function WorkspaceHub({ workspaces, onChanged }: WorkspaceHubProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [orgName, setOrgName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("General");
  const [creating, setCreating] = useState(false);

  const [inviteToken, setInviteToken] = useState("");
  const [accepting, setAccepting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get("invite");
    if (tokenFromUrl) {
      queueMicrotask(() => {
        setInviteToken(tokenFromUrl);
      });
    }
  }, []);

  async function handleCreateOrg(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setCreating(true);
    setErrorMessage(null);

    try {
      await createOrganization(token, {
        name: orgName,
        initialWorkspaceName: workspaceName || "General",
      });
      setOrgName("");
      setWorkspaceName("General");
      onChanged();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Failed to create organization");
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleAcceptInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !inviteToken.trim()) return;

    setAccepting(true);
    setErrorMessage(null);
    setInviteMessage(null);

    try {
      await acceptWorkspaceInvitation(token, inviteToken.trim());
      setInviteToken("");
      setInviteMessage("Joined workspace successfully!");
      onChanged();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Failed to accept invitation");
      }
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Your Workspaces</h2>
          <span className="text-xs text-zinc-500">
            Select a workspace to manage members &amp; invites
          </span>
        </div>

        {workspaces.length === 0 ? (
          <p className="text-sm text-zinc-500">
            You don&apos;t belong to any workspace yet. Create an organization
            below or accept an invite token.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">
                    {ws.name}
                  </span>
                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    {ws.role}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  {ws.organization.name} · {ws.memberCount} member
                  {ws.memberCount === 1 ? "" : "s"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {inviteMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          {inviteMessage}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={(e) => void handleCreateOrg(e)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
        >
          <h3 className="font-semibold text-base">
            Create Organization &amp; Workspace
          </h3>
          <div>
            <label
              htmlFor="orgName"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
            >
              Organization name
            </label>
            <input
              id="orgName"
              type="text"
              required
              minLength={2}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Acme Corp"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="workspaceName"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
            >
              Initial workspace name
            </label>
            <input
              id="workspaceName"
              type="text"
              required
              minLength={2}
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="General"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
          >
            {creating ? "Creating..." : "Create organization"}
          </button>
        </form>

        <form
          onSubmit={(e) => void handleAcceptInvite(e)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
        >
          <h3 className="font-semibold text-base">Accept Workspace Invite</h3>
          <div>
            <label
              htmlFor="inviteToken"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
            >
              Invitation token
            </label>
            <input
              id="inviteToken"
              type="text"
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste invitation token"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={accepting}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-50 cursor-pointer"
          >
            {accepting ? "Joining..." : "Join workspace"}
          </button>
        </form>
      </div>
    </div>
  );
}

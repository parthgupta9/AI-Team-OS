"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ApiClientError } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-storage";
import { getCurrentUser } from "@/services/auth.service";
import {
  createWorkspaceInvitation,
  getWorkspaceDetails,
  listWorkspaceInvitations,
  listWorkspaceMembers,
  listWorkspaces,
  removeWorkspaceMember,
  revokeWorkspaceInvitation,
  updateWorkspaceMemberRole,
} from "@/services/workspace.service";
import type {
  PublicUser,
  WorkspaceInvitationItem,
  WorkspaceMemberItem,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/api";

const ASSIGNABLE_ROLES: Array<Exclude<WorkspaceRole, "OWNER">> = [
  "ADMIN",
  "MANAGER",
  "MEMBER",
  "GUEST",
];

export function WorkspaceDetailView({ workspaceId }: { workspaceId: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<Exclude<WorkspaceRole, "OWNER">>("MEMBER");
  const [inviting, setInviting] = useState(false);

  const isAdmin =
    workspace?.role === "OWNER" || workspace?.role === "ADMIN";

  async function loadWorkspaceData(token: string) {
    const [wsRes, membersRes] = await Promise.all([
      getWorkspaceDetails(token, workspaceId),
      listWorkspaceMembers(token, workspaceId),
    ]);

    setWorkspace(wsRes.data.workspace);
    setMembers(membersRes.data.members);

    if (
      wsRes.data.workspace.role === "OWNER" ||
      wsRes.data.workspace.role === "ADMIN"
    ) {
      const invRes = await listWorkspaceInvitations(token, workspaceId);
      setInvitations(invRes.data.invitations);
    }
  }

  useEffect(() => {
    let active = true;
    const token = getAccessToken();

    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setErrorMessage("Please sign in to view this workspace.");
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
    ])
      .then(async ([meRes, allWsRes, wsRes, membersRes]) => {
        if (!active) return;
        setUser(meRes.data.user);
        setWorkspaces(allWsRes.data.workspaces);
        setWorkspace(wsRes.data.workspace);
        setMembers(membersRes.data.members);

        if (
          wsRes.data.workspace.role === "OWNER" ||
          wsRes.data.workspace.role === "ADMIN"
        ) {
          const invRes = await listWorkspaceInvitations(token, workspaceId);
          if (active) setInvitations(invRes.data.invitations);
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiClientError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("Unable to load workspace.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;

    setInviting(true);
    setErrorMessage(null);

    try {
      await createWorkspaceInvitation(token, workspaceId, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteEmail("");
      await loadWorkspaceData(token);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(
    memberId: string,
    role: Exclude<WorkspaceRole, "OWNER">,
  ) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await updateWorkspaceMemberRole(token, workspaceId, memberId, role);
      await loadWorkspaceData(token);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    }
  }

  async function handleRemoveMember(memberId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await removeWorkspaceMember(token, workspaceId, memberId);
      await loadWorkspaceData(token);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    }
  }

  async function handleRevokeInvite(invitationId: string) {
    const token = getAccessToken();
    if (!token) return;

    setErrorMessage(null);
    try {
      await revokeWorkspaceInvitation(token, workspaceId, invitationId);
      await loadWorkspaceData(token);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black text-sm text-zinc-500">
        Loading workspace...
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
      title={workspace.name}
      subtitle={`${workspace.organization.name} · Role: ${workspace.role}`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Organization</p>
            <p className="mt-1 text-base font-semibold truncate">
              {workspace.organization.name}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Members</p>
            <p className="mt-1 text-base font-semibold">{members.length}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5">
            <p className="text-xs font-medium text-zinc-500">Your Role</p>
            <p className="mt-1 text-base font-semibold">{workspace.role}</p>
          </div>
        </div>

      {errorMessage && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
        <h2 className="font-semibold text-base">Members</h2>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {members.map((member) => (
            <div
              key={member.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-medium">{member.user.name}</p>
                <p className="text-xs text-zinc-500">{member.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && member.role !== "OWNER" ? (
                  <select
                    value={member.role}
                    onChange={(e) =>
                      void handleRoleChange(
                        member.id,
                        e.target.value as Exclude<WorkspaceRole, "OWNER">,
                      )
                    }
                    className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-2.5 py-1 text-xs"
                  >
                    {ASSIGNABLE_ROLES.map((role) => (
                      <option
                        key={role}
                        value={role}
                        className="bg-white dark:bg-zinc-950"
                      >
                        {role}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-900 px-2.5 py-0.5 text-xs font-medium">
                    {member.role}
                  </span>
                )}

                {isAdmin && member.role !== "OWNER" && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveMember(member.id)}
                    className="rounded-lg border border-rose-500/30 px-2.5 py-1 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isAdmin && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-5">
          <h2 className="font-semibold text-base">Invite Teammate</h2>
          <form
            onSubmit={(e) => void handleInvite(e)}
            className="flex flex-wrap gap-3"
          >
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="flex-1 min-w-[200px] rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(
                  e.target.value as Exclude<WorkspaceRole, "OWNER">,
                )
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
            >
              {ASSIGNABLE_ROLES.map((role) => (
                <option
                  key={role}
                  value={role}
                  className="bg-white dark:bg-zinc-950"
                >
                  {role}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={inviting}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              {inviting ? "Sending..." : "Create invite"}
            </button>
          </form>

          {invitations.length > 0 && (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-zinc-200 dark:border-zinc-800 pt-3">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-sm">
                      {inv.email} · {inv.role}
                    </p>
                    <p className="font-mono text-zinc-500 break-all">
                      Token: {inv.token}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-900 px-2.5 py-0.5 font-medium">
                      {inv.status}
                    </span>
                    {inv.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => void handleRevokeInvite(inv.id)}
                        className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>
    </AppShell>
  );
}

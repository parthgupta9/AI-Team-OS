import { apiFetch } from "@/lib/api-client";
import type {
  ApiSuccess,
  OrganizationSummary,
  WorkspaceInvitationItem,
  WorkspaceMemberItem,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/api";

export function listOrganizations(
  token: string,
): Promise<ApiSuccess<{ organizations: OrganizationSummary[] }>> {
  return apiFetch<ApiSuccess<{ organizations: OrganizationSummary[] }>>(
    "/api/v1/organizations",
    { method: "GET", token, cache: "no-store" },
  );
}

export function createOrganization(
  token: string,
  payload: { name: string; initialWorkspaceName?: string },
): Promise<
  ApiSuccess<{
    organization: OrganizationSummary;
    workspace: { id: string; name: string; slug: string };
  }>
> {
  return apiFetch("/api/v1/organizations", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function listWorkspaces(
  token: string,
): Promise<ApiSuccess<{ workspaces: WorkspaceSummary[] }>> {
  return apiFetch<ApiSuccess<{ workspaces: WorkspaceSummary[] }>>(
    "/api/v1/workspaces",
    { method: "GET", token, cache: "no-store" },
  );
}

export function getWorkspaceDetails(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ workspace: WorkspaceSummary }>> {
  return apiFetch<ApiSuccess<{ workspace: WorkspaceSummary }>>(
    `/api/v1/workspaces/${workspaceId}`,
    { method: "GET", token, cache: "no-store" },
  );
}

export function listWorkspaceMembers(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ members: WorkspaceMemberItem[] }>> {
  return apiFetch<ApiSuccess<{ members: WorkspaceMemberItem[] }>>(
    `/api/v1/workspaces/${workspaceId}/members`,
    { method: "GET", token, cache: "no-store" },
  );
}

export function updateWorkspaceMemberRole(
  token: string,
  workspaceId: string,
  memberId: string,
  role: Exclude<WorkspaceRole, "OWNER">,
): Promise<ApiSuccess<{ member: WorkspaceMemberItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/members/${memberId}`,
    {
      method: "PATCH",
      token,
      body: JSON.stringify({ role }),
    },
  );
}

export function removeWorkspaceMember(
  token: string,
  workspaceId: string,
  memberId: string,
): Promise<{ success: true; message: string }> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/members/${memberId}`, {
    method: "DELETE",
    token,
  });
}

export function listWorkspaceInvitations(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ invitations: WorkspaceInvitationItem[] }>> {
  return apiFetch<ApiSuccess<{ invitations: WorkspaceInvitationItem[] }>>(
    `/api/v1/workspaces/${workspaceId}/invitations`,
    { method: "GET", token, cache: "no-store" },
  );
}

export function createWorkspaceInvitation(
  token: string,
  workspaceId: string,
  payload: { email: string; role: Exclude<WorkspaceRole, "OWNER"> },
): Promise<ApiSuccess<{ invitation: WorkspaceInvitationItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/invitations`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function revokeWorkspaceInvitation(
  token: string,
  workspaceId: string,
  invitationId: string,
): Promise<{ success: true; message: string }> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/invitations/${invitationId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function acceptWorkspaceInvitation(
  token: string,
  inviteToken: string,
): Promise<ApiSuccess<{ membership: { workspaceId: string; role: WorkspaceRole } }>> {
  return apiFetch(`/api/v1/workspaces/invitations/${inviteToken}/accept`, {
    method: "POST",
    token,
  });
}

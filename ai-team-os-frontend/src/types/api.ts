export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[] | undefined>;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface HealthResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

export interface DbHealthResponse {
  success: boolean;
  database: "connected" | "disconnected";
  timestamp: string;
}

export interface RedisHealthResponse {
  success: boolean;
  redis: "connected" | "disconnected" | "unexpected_response";
  timestamp: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponseData {
  user: PublicUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  accessToken: string;
  user: PublicUser;
}

export interface MeResponseData {
  user: PublicUser;
}

export interface LogoutResponse {
  success: true;
  message: string;
}

export type WorkspaceRole = "OWNER" | "ADMIN" | "MANAGER" | "MEMBER" | "GUEST";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
  _count?: {
    workspaces: number;
  };
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  organizationId: string;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  role: WorkspaceRole;
  memberCount: number;
  joinedAt: string;
  createdAt: string;
}

export interface WorkspaceMemberItem {
  id: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface WorkspaceInvitationItem {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
}

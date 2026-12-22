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

export type TaskStatus =
  | "BACKLOG"
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "DONE";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface UserSummary {
  id: string;
  name: string;
  email: string;
}

export interface ProjectItem {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  createdBy: UserSummary;
  _count?: {
    tasks: number;
  };
}

export interface TaskItem {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  assigneeId: string | null;
  reporterId: string;
  dueDate: string | null;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  assignee: UserSummary | null;
  reporter: UserSummary;
  _count?: {
    comments: number;
  };
}

export interface TaskCommentItem {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
  author: UserSummary;
}

export interface TaskActivityItem {
  id: string;
  taskId: string;
  actorId: string;
  action: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: UserSummary;
}

export interface TaskDetailItem extends TaskItem {
  project: {
    id: string;
    name: string;
    key: string;
  };
  comments: TaskCommentItem[];
  activities: TaskActivityItem[];
}

export type ChannelType = "PUBLIC" | "PRIVATE" | "DIRECT";

export interface ChannelMemberItem {
  id: string;
  channelId: string;
  userId: string;
  joinedAt: string;
  lastReadAt: string | null;
  user: UserSummary;
}

export interface ChannelItem {
  id: string;
  workspaceId: string;
  name: string;
  slug: string | null;
  type: ChannelType;
  description: string | null;
  createdById: string;
  createdAt: string;
  members: ChannelMemberItem[];
  _count?: {
    messages: number;
  };
}

export interface ChatMessageItem {
  id: string;
  workspaceId: string;
  channelId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: UserSummary;
}

export type NotificationType =
  | "TASK_ASSIGNED"
  | "TASK_COMMENTED"
  | "WORKSPACE_INVITE"
  | "DIRECT_MESSAGE"
  | "SYSTEM";

export interface NotificationItem {
  id: string;
  userId: string;
  workspaceId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

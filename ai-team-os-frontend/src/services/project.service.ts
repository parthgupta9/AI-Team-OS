import { apiFetch } from "@/lib/api-client";
import type {
  ApiSuccess,
  ProjectItem,
  TaskCommentItem,
  TaskDetailItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types/api";

export function listProjects(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ projects: ProjectItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/projects`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createProject(
  token: string,
  workspaceId: string,
  payload: { name: string; key: string; description?: string },
): Promise<ApiSuccess<{ project: ProjectItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/projects`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function getProject(
  token: string,
  workspaceId: string,
  projectId: string,
): Promise<ApiSuccess<{ project: ProjectItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/projects/${projectId}`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function listProjectTasks(
  token: string,
  workspaceId: string,
  projectId: string,
): Promise<ApiSuccess<{ tasks: TaskItem[] }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    {
      method: "GET",
      token,
      cache: "no-store",
    },
  );
}

export function createTask(
  token: string,
  workspaceId: string,
  projectId: string,
  payload: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assigneeId?: string | null;
    labels?: string[];
  },
): Promise<ApiSuccess<{ task: TaskItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    },
  );
}

export function getTaskDetails(
  token: string,
  workspaceId: string,
  taskId: string,
): Promise<ApiSuccess<{ task: TaskDetailItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function updateTask(
  token: string,
  workspaceId: string,
  taskId: string,
  payload: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    assigneeId?: string | null;
    labels?: string[];
  },
): Promise<ApiSuccess<{ task: TaskItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteTask(
  token: string,
  workspaceId: string,
  taskId: string,
): Promise<{ success: true; message: string }> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}`, {
    method: "DELETE",
    token,
  });
}

export function addTaskComment(
  token: string,
  workspaceId: string,
  taskId: string,
  content: string,
): Promise<ApiSuccess<{ comment: TaskCommentItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/tasks/${taskId}/comments`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ content }),
    },
  );
}

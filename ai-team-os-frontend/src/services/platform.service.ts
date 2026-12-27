import { apiFetch } from "@/lib/api-client";
import type {
  AgentRunItem,
  AiConversationItem,
  AiMessageItem,
  ApiSuccess,
  DocumentItem,
  MeetingItem,
  RagCitationItem,
  WorkflowExecutionItem,
  WorkflowItem,
} from "@/types/api";

// Documents & RAG
export function listDocuments(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ documents: DocumentItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/documents`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createDocument(
  token: string,
  workspaceId: string,
  payload: { title: string; content: string },
): Promise<ApiSuccess<{ document: DocumentItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/documents`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function queryDocumentsRag(
  token: string,
  workspaceId: string,
  query: string,
): Promise<ApiSuccess<{ answer: string; citations: RagCitationItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/documents/query`, {
    method: "POST",
    token,
    body: JSON.stringify({ query }),
  });
}

// AI Assistant & Agents
export function listAiConversations(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ conversations: AiConversationItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/ai/conversations`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createAiConversation(
  token: string,
  workspaceId: string,
  title = "Workspace Assistant",
): Promise<ApiSuccess<{ conversation: AiConversationItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/ai/conversations`, {
    method: "POST",
    token,
    body: JSON.stringify({ title }),
  });
}

export function getAiConversation(
  token: string,
  workspaceId: string,
  conversationId: string,
): Promise<
  ApiSuccess<{
    conversation: AiConversationItem & { messages: AiMessageItem[] };
  }>
> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/ai/conversations/${conversationId}`,
    { method: "GET", token, cache: "no-store" },
  );
}

export function sendAiMessage(
  token: string,
  workspaceId: string,
  conversationId: string,
  content: string,
): Promise<
  ApiSuccess<{ userMessage: AiMessageItem; assistantMessage: AiMessageItem }>
> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/ai/conversations/${conversationId}/messages`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ content }),
    },
  );
}

export function listAgentRuns(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ runs: AgentRunItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/ai/agents/runs`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function runWorkspaceAgent(
  token: string,
  workspaceId: string,
  payload: {
    agentType: "PROJECT_MANAGER" | "TASK_PLANNER" | "RESEARCH_AGENT";
    goal: string;
    projectId?: string;
    requireApproval?: boolean;
  },
): Promise<ApiSuccess<{ run: AgentRunItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/ai/agents/run`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function approveAgentRun(
  token: string,
  workspaceId: string,
  runId: string,
): Promise<ApiSuccess<{ run: AgentRunItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/ai/agents/runs/${runId}/approve`,
    {
      method: "POST",
      token,
    },
  );
}

// Meetings
export function listMeetings(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ meetings: MeetingItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/meetings`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createMeeting(
  token: string,
  workspaceId: string,
  payload: { title: string; description?: string; notes?: string },
): Promise<ApiSuccess<{ meeting: MeetingItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/meetings`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function summarizeMeeting(
  token: string,
  workspaceId: string,
  meetingId: string,
): Promise<ApiSuccess<{ meeting: MeetingItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/meetings/${meetingId}/summarize`,
    {
      method: "POST",
      token,
    },
  );
}

export function updateMeeting(
  token: string,
  workspaceId: string,
  meetingId: string,
  payload: {
    title?: string;
    status?: "SCHEDULED" | "LIVE" | "ENDED";
    notes?: string | null;
  },
): Promise<ApiSuccess<{ meeting: MeetingItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/meetings/${meetingId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(payload),
  });
}

export function getMeetingJoinToken(
  token: string,
  workspaceId: string,
  meetingId: string,
): Promise<
  ApiSuccess<{ token: string; serverUrl: string; roomName: string }>
> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/meetings/${meetingId}/token`,
    {
      method: "POST",
      token,
    },
  );
}

// Workflows
export function listWorkflows(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ workflows: WorkflowItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/workflows`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createWorkflow(
  token: string,
  workspaceId: string,
  payload: {
    name: string;
    trigger: "TASK_MOVED_TO_REVIEW" | "TASK_CREATED" | "MANUAL";
    action: "AI_REVIEW_CHECKLIST" | "NOTIFY_OWNER" | "SYSTEM_LOG";
  },
): Promise<ApiSuccess<{ workflow: WorkflowItem }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/workflows`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function listWorkflowExecutions(
  token: string,
  workspaceId: string,
): Promise<ApiSuccess<{ executions: WorkflowExecutionItem[] }>> {
  return apiFetch(`/api/v1/workspaces/${workspaceId}/workflows/executions`, {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function triggerWorkflow(
  token: string,
  workspaceId: string,
  workflowId: string,
): Promise<ApiSuccess<{ execution: WorkflowExecutionItem }>> {
  return apiFetch(
    `/api/v1/workspaces/${workspaceId}/workflows/${workflowId}/trigger`,
    {
      method: "POST",
      token,
    },
  );
}

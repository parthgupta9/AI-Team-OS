import { Prisma } from "../../generated/prisma/client.js";
import type { WorkflowTrigger } from "../../generated/prisma/enums.js";
import { prisma } from "../../config/database.js";
import { enqueueNotification } from "../../queues/notification.queue.js";
import { AppError } from "../../utils/app-error.js";
import type {
  CreateWorkflowInput,
  UpdateWorkflowInput,
} from "./workflows.schema.js";

export async function createWorkflow(
  workspaceId: string,
  createdById: string,
  input: CreateWorkflowInput,
) {
  return prisma.workflow.create({
    data: {
      workspaceId,
      createdById,
      name: input.name,
      trigger: input.trigger,
      action: input.action,
      isActive: input.isActive,
    },
    include: {
      _count: { select: { executions: true } },
    },
  });
}

export async function listWorkspaceWorkflows(workspaceId: string) {
  return prisma.workflow.findMany({
    where: { workspaceId },
    include: {
      _count: { select: { executions: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function listWorkflowExecutions(workspaceId: string) {
  return prisma.workflowExecution.findMany({
    where: { workspaceId },
    include: {
      workflow: {
        select: { id: true, name: true, trigger: true, action: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}

export async function updateWorkflow(
  workspaceId: string,
  workflowId: string,
  input: UpdateWorkflowInput,
) {
  const existing = await prisma.workflow.findFirst({
    where: { id: workflowId, workspaceId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError("Workflow not found", 404);
  }

  return prisma.workflow.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: {
      _count: { select: { executions: true } },
    },
  });
}

export async function deleteWorkflow(workspaceId: string, workflowId: string) {
  const existing = await prisma.workflow.findFirst({
    where: { id: workflowId, workspaceId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError("Workflow not found", 404);
  }
  await prisma.workflow.delete({ where: { id: existing.id } });
}

async function runSingleWorkflow(
  workflow: {
    id: string;
    workspaceId: string;
    createdById: string;
    name: string;
    trigger: WorkflowTrigger;
    action: "AI_REVIEW_CHECKLIST" | "NOTIFY_OWNER" | "SYSTEM_LOG";
  },
  payload: Record<string, unknown>,
) {
  let output: Prisma.InputJsonValue = {
    executedAt: new Date().toISOString(),
  };

  if (workflow.action === "AI_REVIEW_CHECKLIST") {
    const title =
      typeof payload.taskTitle === "string" ? payload.taskTitle : "Task";
    output = {
      checklist: [
        `Verify acceptance criteria for "${title}"`,
        "Confirm TypeScript & automated tests pass",
        "Check multi-tenant workspace authorization",
      ],
    };
  } else if (workflow.action === "NOTIFY_OWNER") {
    const taskTitle =
      typeof payload.taskTitle === "string" ? payload.taskTitle.trim() : "";
    const notificationBody =
      payload.manual === true
        ? "This workflow was run manually."
        : workflow.trigger === "TASK_CREATED"
          ? taskTitle
            ? `New task created: "${taskTitle}".`
            : "A new task was created."
          : workflow.trigger === "TASK_MOVED_TO_REVIEW"
            ? taskTitle
              ? `Task moved to review: "${taskTitle}".`
              : "A task moved to review."
            : "Workflow triggered.";

    await enqueueNotification({
      userId: workflow.createdById,
      workspaceId: workflow.workspaceId,
      type: "SYSTEM",
      title: `Workflow "${workflow.name}" triggered`,
      body: notificationBody,
    });
    output = { notifiedUserId: workflow.createdById };
  }

  return prisma.workflowExecution.create({
    data: {
      workflowId: workflow.id,
      workspaceId: workflow.workspaceId,
      status: "COMPLETED",
      input: payload as Prisma.InputJsonValue,
      output,
    },
  });
}

export async function triggerWorkflowById(
  workspaceId: string,
  workflowId: string,
  actorUserId: string,
) {
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, workspaceId },
  });
  if (!workflow) {
    throw new AppError("Workflow not found", 404);
  }
  return runSingleWorkflow(workflow, {
    manual: true,
    triggeredBy: actorUserId,
  });
}

export async function dispatchWorkspaceWorkflows(
  workspaceId: string,
  trigger: WorkflowTrigger,
  payload: Record<string, unknown>,
): Promise<void> {
  try {
    const workflows = await prisma.workflow.findMany({
      where: { workspaceId, trigger, isActive: true },
    });

    for (const wf of workflows) {
      await runSingleWorkflow(wf, payload);
    }
  } catch (error) {
    console.error("Failed to dispatch workspace workflows:", error);
  }
}

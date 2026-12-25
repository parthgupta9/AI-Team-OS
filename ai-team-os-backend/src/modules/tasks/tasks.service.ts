import { Prisma } from "../../generated/prisma/client.js";
import type { TaskPriority, TaskStatus } from "../../generated/prisma/enums.js";
import { prisma } from "../../config/database.js";
import { enqueueNotification } from "../../queues/notification.queue.js";
import { dispatchWorkspaceWorkflows } from "../workflows/workflows.service.js";
import { AppError } from "../../utils/app-error.js";
import type {
  CreateCommentInput,
  CreateTaskInput,
  UpdateTaskInput,
} from "./tasks.schema.js";

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect;

const taskInclude = {
  assignee: { select: userSummarySelect },
  reporter: { select: userSummarySelect },
  _count: {
    select: {
      comments: true,
    },
  },
} satisfies Prisma.TaskInclude;

async function assertWorkspaceMemberUser(
  workspaceId: string,
  userId: string,
): Promise<void> {
  const member = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    select: { id: true },
  });

  if (!member) {
    throw new AppError(
      "Assignee must be a member of this workspace",
      400,
    );
  }
}

export async function createTask(
  workspaceId: string,
  projectId: string,
  reporterId: string,
  input: CreateTaskInput,
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!project) {
    throw new AppError("Project not found in this workspace", 404);
  }

  if (input.assigneeId) {
    await assertWorkspaceMemberUser(workspaceId, input.assigneeId);
  }

  const task = await prisma.$transaction(async (tx) => {
    const maxPos = await tx.task.aggregate({
      where: { workspaceId, projectId, status: input.status },
      _max: { position: true },
    });

    const created = await tx.task.create({
      data: {
        workspaceId,
        projectId,
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        position: (maxPos._max.position ?? -1) + 1,
        assigneeId: input.assigneeId ?? null,
        reporterId,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        labels: input.labels,
      },
      include: taskInclude,
    });

    await tx.taskActivity.create({
      data: {
        taskId: created.id,
        actorId: reporterId,
        action: "CREATED",
        metadata: {
          status: created.status,
          priority: created.priority,
        },
      },
    });

    return created;
  });

  if (task.assigneeId && task.assigneeId !== reporterId) {
    await enqueueNotification({
      userId: task.assigneeId,
      workspaceId,
      type: "TASK_ASSIGNED",
      title: "New task assigned",
      body: `You were assigned to "${task.title}"`,
      link: `/workspaces/${workspaceId}/projects/${projectId}`,
    });
  }

  await dispatchWorkspaceWorkflows(workspaceId, "TASK_CREATED", {
    taskId: task.id,
    taskTitle: task.title,
    projectId: task.projectId,
  });

  return task;
}

export async function listProjectTasks(
  workspaceId: string,
  projectId: string,
  filters: {
    status?: TaskStatus;
    priority?: TaskPriority;
    assigneeId?: string;
  },
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!project) {
    throw new AppError("Project not found in this workspace", 404);
  }

  return prisma.task.findMany({
    where: {
      workspaceId,
      projectId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priority ? { priority: filters.priority } : {}),
      ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
    },
    include: taskInclude,
    orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "desc" }],
  });
}

export async function getTaskDetails(workspaceId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, workspaceId },
    include: {
      ...taskInclude,
      project: {
        select: { id: true, name: true, key: true },
      },
      comments: {
        include: {
          author: { select: userSummarySelect },
        },
        orderBy: { createdAt: "asc" },
      },
      activities: {
        include: {
          actor: { select: userSummarySelect },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    },
  });

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  return task;
}

export async function updateTask(
  workspaceId: string,
  taskId: string,
  actorId: string,
  input: UpdateTaskInput,
) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, workspaceId },
  });

  if (!existing) {
    throw new AppError("Task not found", 404);
  }

  if (input.assigneeId) {
    await assertWorkspaceMemberUser(workspaceId, input.assigneeId);
  }

  const activities: Array<{ action: string; metadata: Prisma.InputJsonValue }> =
    [];

  if (input.status !== undefined && input.status !== existing.status) {
    activities.push({
      action: "STATUS_CHANGED",
      metadata: { from: existing.status, to: input.status },
    });
  }

  if (input.priority !== undefined && input.priority !== existing.priority) {
    activities.push({
      action: "PRIORITY_CHANGED",
      metadata: { from: existing.priority, to: input.priority },
    });
  }

  if (
    input.assigneeId !== undefined &&
    input.assigneeId !== existing.assigneeId
  ) {
    activities.push({
      action: "ASSIGNEE_CHANGED",
      metadata: { from: existing.assigneeId, to: input.assigneeId },
    });
  }

  const updatedTask = await prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.position !== undefined ? { position: input.position } : {}),
        ...(input.assigneeId !== undefined
          ? { assigneeId: input.assigneeId }
          : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
          : {}),
        ...(input.labels !== undefined ? { labels: input.labels } : {}),
      },
      include: taskInclude,
    });

    if (activities.length > 0) {
      await tx.taskActivity.createMany({
        data: activities.map((activity) => ({
          taskId: existing.id,
          actorId,
          action: activity.action,
          metadata: activity.metadata,
        })),
      });
    }

    return updated;
  });

  if (
    input.assigneeId &&
    input.assigneeId !== existing.assigneeId &&
    input.assigneeId !== actorId
  ) {
    await enqueueNotification({
      userId: input.assigneeId,
      workspaceId,
      type: "TASK_ASSIGNED",
      title: "Task assigned to you",
      body: `You were assigned to "${updatedTask.title}"`,
      link: `/workspaces/${workspaceId}/projects/${updatedTask.projectId}`,
    });
  }

  if (
    input.status === "IN_REVIEW" &&
    existing.status !== "IN_REVIEW"
  ) {
    await dispatchWorkspaceWorkflows(workspaceId, "TASK_MOVED_TO_REVIEW", {
      taskId: updatedTask.id,
      taskTitle: updatedTask.title,
      projectId: updatedTask.projectId,
    });
  }

  return updatedTask;
}

export async function deleteTask(workspaceId: string, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Task not found", 404);
  }

  await prisma.task.delete({
    where: { id: existing.id },
  });
}

export async function addTaskComment(
  workspaceId: string,
  taskId: string,
  authorId: string,
  input: CreateCommentInput,
) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, workspaceId },
    select: {
      id: true,
      title: true,
      projectId: true,
      assigneeId: true,
      reporterId: true,
    },
  });

  if (!existing) {
    throw new AppError("Task not found", 404);
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.taskComment.create({
      data: {
        taskId: existing.id,
        authorId,
        content: input.content,
      },
      include: {
        author: { select: userSummarySelect },
      },
    });

    await tx.taskActivity.create({
      data: {
        taskId: existing.id,
        actorId: authorId,
        action: "COMMENTED",
        metadata: { commentId: created.id },
      },
    });

    return created;
  });

  const recipients = Array.from(
    new Set([existing.assigneeId, existing.reporterId].filter(Boolean)),
  ).filter((id): id is string => Boolean(id) && id !== authorId);

  for (const recipientId of recipients) {
    await enqueueNotification({
      userId: recipientId,
      workspaceId,
      type: "TASK_COMMENTED",
      title: `New comment on "${existing.title}"`,
      body: input.content.slice(0, 140),
      link: `/workspaces/${workspaceId}/projects/${existing.projectId}`,
    });
  }

  return comment;
}

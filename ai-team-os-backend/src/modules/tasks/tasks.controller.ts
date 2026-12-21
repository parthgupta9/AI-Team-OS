import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { TaskPriority, TaskStatus } from "../../generated/prisma/enums.js";
import { AppError } from "../../utils/app-error.js";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  createCommentSchema,
  createTaskSchema,
  updateTaskSchema,
} from "./tasks.schema.js";
import {
  addTaskComment,
  createTask,
  deleteTask,
  getTaskDetails,
  listProjectTasks,
  updateTask,
} from "./tasks.service.js";

const uuidSchema = z.uuid();

function handleError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
  context: string,
) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      success: false,
      message: error.message,
    });
  }

  request.log.error(error, context);
  return reply.status(500).send({
    success: false,
    message: "Internal server error",
  });
}

export async function createTaskController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { projectId?: string };
  if (!params.projectId || !uuidSchema.safeParse(params.projectId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid projectId parameter is required",
    });
  }

  const parsed = createTaskSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const task = await createTask(
      member.workspaceId,
      params.projectId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Task created successfully",
      data: { task },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating task");
  }
}

const listTasksQuerySchema = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assigneeId: z.uuid().optional(),
});

export async function listProjectTasksController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { projectId?: string };
  if (!params.projectId || !uuidSchema.safeParse(params.projectId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid projectId parameter is required",
    });
  }

  const queryParsed = listTasksQuerySchema.safeParse(request.query);
  if (!queryParsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Invalid filter query parameters",
      errors: z.flattenError(queryParsed.error).fieldErrors,
    });
  }

  try {
    const tasks = await listProjectTasks(
      request.workspaceMember!.workspaceId,
      params.projectId,
      queryParsed.data as {
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string;
      },
    );
    return reply.status(200).send({
      success: true,
      data: { tasks },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing tasks");
  }
}

export async function getTaskController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { taskId?: string };
  if (!params.taskId || !uuidSchema.safeParse(params.taskId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid taskId parameter is required",
    });
  }

  try {
    const task = await getTaskDetails(
      request.workspaceMember!.workspaceId,
      params.taskId,
    );
    return reply.status(200).send({
      success: true,
      data: { task },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error fetching task");
  }
}

export async function updateTaskController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { taskId?: string };
  if (!params.taskId || !uuidSchema.safeParse(params.taskId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid taskId parameter is required",
    });
  }

  const parsed = updateTaskSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const task = await updateTask(
      member.workspaceId,
      params.taskId,
      member.userId,
      parsed.data,
    );
    return reply.status(200).send({
      success: true,
      message: "Task updated successfully",
      data: { task },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error updating task");
  }
}

export async function deleteTaskController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { taskId?: string };
  if (!params.taskId || !uuidSchema.safeParse(params.taskId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid taskId parameter is required",
    });
  }

  try {
    await deleteTask(request.workspaceMember!.workspaceId, params.taskId);
    return reply.status(200).send({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    return handleError(error, request, reply, "Error deleting task");
  }
}

export async function addCommentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { taskId?: string };
  if (!params.taskId || !uuidSchema.safeParse(params.taskId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid taskId parameter is required",
    });
  }

  const parsed = createCommentSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const comment = await addTaskComment(
      member.workspaceId,
      params.taskId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Comment added",
      data: { comment },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error adding comment");
  }
}

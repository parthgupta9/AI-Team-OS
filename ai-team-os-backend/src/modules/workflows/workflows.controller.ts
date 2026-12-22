import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createWorkflowSchema,
  updateWorkflowSchema,
} from "./workflows.schema.js";
import {
  createWorkflow,
  deleteWorkflow,
  listWorkflowExecutions,
  listWorkspaceWorkflows,
  triggerWorkflowById,
  updateWorkflow,
} from "./workflows.service.js";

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

export async function createWorkflowController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createWorkflowSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const workflow = await createWorkflow(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      data: { workflow },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating workflow");
  }
}

export async function listWorkflowsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const workflows = await listWorkspaceWorkflows(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { workflows },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing workflows");
  }
}

export async function listWorkflowExecutionsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const executions = await listWorkflowExecutions(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { executions },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing executions");
  }
}

export async function updateWorkflowController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { workflowId?: string };
  if (!params.workflowId || !uuidSchema.safeParse(params.workflowId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid workflowId parameter is required",
    });
  }

  const parsed = updateWorkflowSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const workflow = await updateWorkflow(
      request.workspaceMember!.workspaceId,
      params.workflowId,
      parsed.data,
    );
    return reply.status(200).send({
      success: true,
      data: { workflow },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error updating workflow");
  }
}

export async function deleteWorkflowController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { workflowId?: string };
  if (!params.workflowId || !uuidSchema.safeParse(params.workflowId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid workflowId parameter is required",
    });
  }

  try {
    await deleteWorkflow(
      request.workspaceMember!.workspaceId,
      params.workflowId,
    );
    return reply.status(200).send({
      success: true,
      message: "Workflow deleted",
    });
  } catch (error) {
    return handleError(error, request, reply, "Error deleting workflow");
  }
}

export async function triggerWorkflowController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { workflowId?: string };
  if (!params.workflowId || !uuidSchema.safeParse(params.workflowId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid workflowId parameter is required",
    });
  }

  try {
    const member = request.workspaceMember!;
    const execution = await triggerWorkflowById(
      member.workspaceId,
      params.workflowId,
      member.userId,
    );
    return reply.status(200).send({
      success: true,
      data: { execution },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error triggering workflow");
  }
}

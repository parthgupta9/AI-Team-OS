import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "./projects.schema.js";
import {
  createProject,
  deleteProject,
  getProjectById,
  listWorkspaceProjects,
  updateProject,
} from "./projects.service.js";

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

export async function createProjectController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createProjectSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const project = await createProject(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Project created successfully",
      data: { project },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating project");
  }
}

export async function listProjectsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const projects = await listWorkspaceProjects(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { projects },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing projects");
  }
}

export async function getProjectController(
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

  try {
    const project = await getProjectById(
      request.workspaceMember!.workspaceId,
      params.projectId,
    );
    return reply.status(200).send({
      success: true,
      data: { project },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error fetching project");
  }
}

export async function updateProjectController(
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

  const parsed = updateProjectSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const project = await updateProject(
      request.workspaceMember!.workspaceId,
      params.projectId,
      parsed.data,
    );
    return reply.status(200).send({
      success: true,
      message: "Project updated successfully",
      data: { project },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error updating project");
  }
}

export async function deleteProjectController(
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

  try {
    await deleteProject(
      request.workspaceMember!.workspaceId,
      params.projectId,
    );
    return reply.status(200).send({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    return handleError(error, request, reply, "Error deleting project");
  }
}

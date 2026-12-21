import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from "./projects.schema.js";

const projectInclude = {
  createdBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      tasks: true,
    },
  },
} satisfies Prisma.ProjectInclude;

export async function createProject(
  workspaceId: string,
  userId: string,
  input: CreateProjectInput,
) {
  try {
    return await prisma.project.create({
      data: {
        workspaceId,
        name: input.name,
        key: input.key,
        description: input.description,
        createdById: userId,
      },
      include: projectInclude,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        `Project key "${input.key}" already exists in this workspace`,
        409,
      );
    }
    throw error;
  }
}

export async function listWorkspaceProjects(workspaceId: string) {
  return prisma.project.findMany({
    where: { workspaceId },
    include: projectInclude,
    orderBy: { createdAt: "desc" },
  });
}

export async function getProjectById(workspaceId: string, projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    include: projectInclude,
  });

  if (!project) {
    throw new AppError("Project not found", 404);
  }

  return project;
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  input: UpdateProjectInput,
) {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Project not found", 404);
  }

  return prisma.project.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    },
    include: projectInclude,
  });
}

export async function deleteProject(workspaceId: string, projectId: string) {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Project not found", 404);
  }

  await prisma.project.delete({
    where: { id: existing.id },
  });
}

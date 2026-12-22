import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  createDocumentSchema,
  ragQuerySchema,
  updateDocumentSchema,
} from "./documents.schema.js";
import {
  createDocument,
  deleteDocument,
  getDocumentById,
  listWorkspaceDocuments,
  queryDocumentsWithRag,
  updateDocument,
} from "./documents.service.js";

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

export async function createDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createDocumentSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const member = request.workspaceMember!;
    const document = await createDocument(
      member.workspaceId,
      member.userId,
      parsed.data,
    );
    return reply.status(201).send({
      success: true,
      message: "Document indexed for RAG",
      data: { document },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error creating document");
  }
}

export async function listDocumentsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const documents = await listWorkspaceDocuments(
      request.workspaceMember!.workspaceId,
    );
    return reply.status(200).send({
      success: true,
      data: { documents },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error listing documents");
  }
}

export async function getDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { documentId?: string };
  if (!params.documentId || !uuidSchema.safeParse(params.documentId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid documentId parameter is required",
    });
  }

  try {
    const document = await getDocumentById(
      request.workspaceMember!.workspaceId,
      params.documentId,
    );
    return reply.status(200).send({
      success: true,
      data: { document },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error fetching document");
  }
}

export async function updateDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { documentId?: string };
  if (!params.documentId || !uuidSchema.safeParse(params.documentId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid documentId parameter is required",
    });
  }

  const parsed = updateDocumentSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const document = await updateDocument(
      request.workspaceMember!.workspaceId,
      params.documentId,
      parsed.data,
    );
    return reply.status(200).send({
      success: true,
      data: { document },
    });
  } catch (error) {
    return handleError(error, request, reply, "Error updating document");
  }
}

export async function deleteDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { documentId?: string };
  if (!params.documentId || !uuidSchema.safeParse(params.documentId).success) {
    return reply.status(400).send({
      success: false,
      message: "Valid documentId parameter is required",
    });
  }

  try {
    await deleteDocument(
      request.workspaceMember!.workspaceId,
      params.documentId,
    );
    return reply.status(200).send({
      success: true,
      message: "Document deleted",
    });
  } catch (error) {
    return handleError(error, request, reply, "Error deleting document");
  }
}

export async function queryDocumentsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = ragQuerySchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const result = await queryDocumentsWithRag(
      request.workspaceMember!.workspaceId,
      parsed.data.query,
      parsed.data.topK,
    );
    return reply.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(error, request, reply, "Error querying documents");
  }
}

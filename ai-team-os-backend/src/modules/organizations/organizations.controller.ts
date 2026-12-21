import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import { createOrganizationSchema } from "./organizations.schema.js";
import {
  createOrganization,
  listUserOrganizations,
} from "./organizations.service.js";

export async function createOrganizationController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = createOrganizationSchema.safeParse(request.body);

  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const result = await createOrganization(request.user.sub, parsed.data);

    return reply.status(201).send({
      success: true,
      message: "Organization and initial workspace created successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        message: error.message,
      });
    }

    request.log.error(error, "Unexpected error creating organization");
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function listOrganizationsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const organizations = await listUserOrganizations(request.user.sub);

    return reply.status(200).send({
      success: true,
      data: { organizations },
    });
  } catch (error) {
    request.log.error(error, "Unexpected error listing organizations");
    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

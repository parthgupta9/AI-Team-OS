import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import { registerSchema } from "./auth.schema.js";
import { registerUser } from "./auth.service.js";

export async function registerController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = registerSchema.safeParse(request.body);

  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const user = await registerUser(parsed.data);

    return reply.status(201).send({
      success: true,
      message: "User registered successfully",
      data: { user },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        message: error.message,
      });
    }

    request.log.error(error, "Unexpected error during user registration");

    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

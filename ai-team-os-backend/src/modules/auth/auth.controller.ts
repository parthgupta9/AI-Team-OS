import { randomUUID } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
  getUserById,
  registerUser,
  revokeToken,
  verifyUserCredentials,
} from "./auth.service.js";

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

export async function loginController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    return reply.status(400).send({
      success: false,
      message: "Validation failed",
      errors: z.flattenError(parsed.error).fieldErrors,
    });
  }

  try {
    const user = await verifyUserCredentials(parsed.data);
    const accessToken = await reply.jwtSign({
      sub: user.id,
      email: user.email,
      jti: randomUUID(),
    });

    return reply.status(200).send({
      success: true,
      message: "Logged in successfully",
      data: {
        accessToken,
        user,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        message: error.message,
      });
    }

    request.log.error(error, "Unexpected error during user login");

    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function meController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const user = await getUserById(request.user.sub);

    return reply.status(200).send({
      success: true,
      data: { user },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        message: error.message,
      });
    }

    request.log.error(error, "Unexpected error fetching current user");

    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function logoutController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    if (request.user.jti) {
      await revokeToken(request.user.jti, request.user.exp);
    }

    return reply.status(200).send({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    request.log.error(error, "Unexpected error during logout");

    return reply.status(500).send({
      success: false,
      message: "Internal server error",
    });
  }
}

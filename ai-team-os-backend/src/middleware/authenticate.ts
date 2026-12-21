import type { FastifyReply, FastifyRequest } from "fastify";
import { isTokenRevoked } from "../modules/auth/auth.service.js";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({
      success: false,
      message: "Unauthorized: invalid or missing token",
    });
  }

  try {
    if (request.user.jti && (await isTokenRevoked(request.user.jti))) {
      return reply.status(401).send({
        success: false,
        message: "Unauthorized: token has been revoked",
      });
    }
  } catch (error) {
    request.log.error(error, "Failed to verify token revocation status");
    return reply.status(503).send({
      success: false,
      message: "Authentication service temporarily unavailable",
    });
  }
}

import type { FastifyInstance } from "fastify";
import jwt from "@fastify/jwt";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; email: string; jti: string };
    user: { sub: string; email: string; jti: string; exp?: number; iat?: number };
  }
}

export async function registerJwt(app: FastifyInstance): Promise<void> {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET environment variable must be set and at least 32 characters long",
    );
  }

  await app.register(jwt, {
    secret,
    sign: {
      expiresIn: "1d",
    },
  });
}

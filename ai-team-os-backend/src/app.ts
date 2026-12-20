
import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./config/database.js";
import { registerJwt } from "./plugins/jwt.js";
import { authRoutes } from "./modules/auth/auth.routes.js";

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  // Register plugins
  await app.register(cors, {
    origin: true,
  });
  await registerJwt(app);

  // Health check
  app.get("/health", async () => {
    return {
      success: true,
      message: "AI Team OS API is running",
      timestamp: new Date().toISOString(),
    };
  });

  // Database health check
  app.get("/health/db", async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      return {
        success: true,
        database: "connected",
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      app.log.error(error, "Database health check failed");

      return reply.status(503).send({
        success: false,
        database: "disconnected",
        timestamp: new Date().toISOString(),
      });
    }
  });

  // API v1 routes
  await app.register(authRoutes, { prefix: "/api/v1/auth" });

  return app;
}

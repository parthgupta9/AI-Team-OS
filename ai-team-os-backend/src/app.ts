
import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./config/database.js";
import { redis } from "./config/redis.js";
import { registerJwt } from "./plugins/jwt.js";
import { registerSocketIO } from "./plugins/socket.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { organizationRoutes } from "./modules/organizations/organizations.routes.js";
import { workspaceRoutes } from "./modules/workspaces/workspaces.routes.js";
import { projectRoutes } from "./modules/projects/projects.routes.js";
import { taskRoutes } from "./modules/tasks/tasks.routes.js";
import { messagingRoutes } from "./modules/messaging/messaging.routes.js";
import { notificationRoutes } from "./modules/notifications/notifications.routes.js";
import { documentRoutes } from "./modules/documents/documents.routes.js";
import { aiRoutes } from "./modules/ai/ai.routes.js";
import { meetingRoutes } from "./modules/meetings/meetings.routes.js";
import { workflowRoutes } from "./modules/workflows/workflows.routes.js";

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  // Register plugins
  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : true;

  await app.register(cors, {
    origin: corsOrigins,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
  await registerJwt(app);

  // Global 404 handler
  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send({
      success: false,
      message: `Route ${request.method} ${request.url} not found`,
    });
  });

  // Global error handler
  app.setErrorHandler((error, request, reply) => {
    const err = error as { statusCode?: number; message?: string };
    const statusCode =
      typeof err.statusCode === "number" && err.statusCode >= 400
        ? err.statusCode
        : 500;

    if (statusCode >= 500) {
      request.log.error(error, "Unhandled server error");
    }

    return reply.status(statusCode).send({
      success: false,
      message:
        statusCode >= 500
          ? "Internal server error"
          : (err.message ?? "Request failed"),
    });
  });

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

  // Redis health check
  app.get("/health/redis", async (_request, reply) => {
    try {
      const pong = await redis.ping();

      return {
        success: pong === "PONG",
        redis: pong === "PONG" ? "connected" : "unexpected_response",
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      app.log.error(error, "Redis health check failed");

      return reply.status(503).send({
        success: false,
        redis: "disconnected",
        timestamp: new Date().toISOString(),
      });
    }
  });

  // API v1 routes
  await app.register(authRoutes, { prefix: "/api/v1/auth" });
  await app.register(organizationRoutes, { prefix: "/api/v1/organizations" });
  await app.register(workspaceRoutes, { prefix: "/api/v1/workspaces" });
  await app.register(projectRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/projects",
  });
  await app.register(taskRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId",
  });
  await app.register(messagingRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/messaging",
  });
  await app.register(notificationRoutes, {
    prefix: "/api/v1/notifications",
  });
  await app.register(documentRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/documents",
  });
  await app.register(aiRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/ai",
  });
  await app.register(meetingRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/meetings",
  });
  await app.register(workflowRoutes, {
    prefix: "/api/v1/workspaces/:workspaceId/workflows",
  });

  registerSocketIO(app);

  return app;
}

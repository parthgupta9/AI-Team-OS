
import Fastify from "fastify";
import cors from "@fastify/cors";

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  // Register plugins
  await app.register(cors, {
    origin: true,
  });

  // Health check
  app.get("/health", async () => {
    return {
      success: true,
      message: "AI Team OS API is running",
      timestamp: new Date().toISOString(),
    };
  });

  return app;
}

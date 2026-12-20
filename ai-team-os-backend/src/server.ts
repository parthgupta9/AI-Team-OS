
import "dotenv/config";
import { buildApp } from "./app.js";
import { disconnectDatabase } from "./config/database.js";

const PORT = Number(process.env.PORT ?? 5000);
const HOST = process.env.HOST ?? "0.0.0.0";

const start = async () => {
  const app = await buildApp();

  const shutdown = async (signal: NodeJS.Signals) => {
    app.log.info({ signal }, "Shutting down server gracefully");
    try {
      await app.close();
      await disconnectDatabase();
      process.exit(0);
    } catch (error) {
      app.log.error(error, "Error during graceful shutdown");
      process.exit(1);
    }
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({
      port: PORT,
      host: HOST,
    });
  } catch (error) {
    app.log.error(error);
    await disconnectDatabase();
    process.exit(1);
  }
};

start();


import "dotenv/config";
import { buildApp } from "./app.js";
import { disconnectDatabase } from "./config/database.js";
import { disconnectRedis } from "./config/redis.js";
import { closeNotificationQueue } from "./queues/notification.queue.js";
import {
  startNotificationWorker,
  stopNotificationWorker,
} from "./workers/notification.worker.js";

const PORT = Number(process.env.PORT ?? 5000);
const HOST = process.env.HOST ?? "0.0.0.0";

const start = async () => {
  const app = await buildApp();
  startNotificationWorker();

  const shutdown = async (signal: NodeJS.Signals) => {
    app.log.info({ signal }, "Shutting down server gracefully");
    try {
      await app.close();
      await Promise.all([
        stopNotificationWorker(),
        closeNotificationQueue(),
        disconnectDatabase(),
        disconnectRedis(),
      ]);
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
    await Promise.all([disconnectDatabase(), disconnectRedis()]);
    process.exit(1);
  }
};

start();

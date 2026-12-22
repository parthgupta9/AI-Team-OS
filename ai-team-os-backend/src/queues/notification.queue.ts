import { Queue } from "bullmq";
import type { NotificationType } from "../generated/prisma/enums.js";

export interface NotificationJobData {
  userId: string;
  workspaceId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
  sendEmail?: boolean;
  emailTo?: string;
}

function getBullConnectionOptions() {
  const raw = process.env.REDIS_URL ?? "redis://localhost:6379";
  const parsed = new URL(raw);

  return {
    host: parsed.hostname || "localhost",
    port: Number(parsed.port || 6379),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    maxRetriesPerRequest: null,
  };
}

export const bullConnectionOptions = getBullConnectionOptions();

let notificationQueue: Queue<NotificationJobData> | null = null;

export function getNotificationQueue(): Queue<NotificationJobData> {
  if (!notificationQueue) {
    notificationQueue = new Queue<NotificationJobData>("notifications", {
      connection: bullConnectionOptions,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }
  return notificationQueue;
}

export async function enqueueNotification(
  data: NotificationJobData,
): Promise<void> {
  try {
    const queue = getNotificationQueue();
    await queue.add("dispatch-notification", data);
  } catch (error) {
    // Non-blocking: log queue dispatch issues without failing the primary API mutation
    console.error("Failed to enqueue notification job:", error);
  }
}

export async function closeNotificationQueue(): Promise<void> {
  if (notificationQueue) {
    await notificationQueue.close();
    notificationQueue = null;
  }
}

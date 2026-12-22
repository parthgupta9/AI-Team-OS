import { Worker, type Job } from "bullmq";
import { prisma } from "../config/database.js";
import { emitUserNotification } from "../plugins/socket.js";
import {
  bullConnectionOptions,
  type NotificationJobData,
} from "../queues/notification.queue.js";

let workerInstance: Worker<NotificationJobData> | null = null;

export async function processNotificationJob(
  job: Job<NotificationJobData>,
): Promise<void> {
  const { userId, workspaceId, type, title, body, link, sendEmail, emailTo } =
    job.data;

  const notification = await prisma.notification.create({
    data: {
      userId,
      workspaceId: workspaceId ?? null,
      type,
      title,
      body,
      link: link ?? null,
    },
  });

  emitUserNotification(userId, notification);

  if (sendEmail && emailTo) {
    // Development email dispatch log (swap with SES/Resend in Phase 13)
    console.info(
      `[EmailWorker] To=${emailTo} Subject="${title}" Body="${body}"`,
    );
  }
}

export function startNotificationWorker(): Worker<NotificationJobData> {
  if (workerInstance) {
    return workerInstance;
  }

  const worker = new Worker<NotificationJobData>(
    "notifications",
    processNotificationJob,
    {
      connection: bullConnectionOptions,
      concurrency: 5,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(
      `Notification job ${job?.id ?? "unknown"} failed:`,
      err.message,
    );
  });

  workerInstance = worker;
  return worker;
}

export async function stopNotificationWorker(): Promise<void> {
  if (workerInstance) {
    await workerInstance.close();
    workerInstance = null;
  }
}

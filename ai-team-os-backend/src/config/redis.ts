import { Redis } from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

const globalForRedis = globalThis as unknown as {
  redis?: Redis;
};

export const redis =
  globalForRedis.redis ??
  new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

if (!globalForRedis.redis) {
  redis.on("error", (error) => {
    // Prevent unhandled 'error' events from crashing the process when Redis is offline
    if (process.env.NODE_ENV !== "test") {
      console.error("Redis client error:", error.message);
    }
  });
}

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

export async function disconnectRedis(): Promise<void> {
  if (redis.status !== "end") {
    await redis.quit().catch(() => {
      redis.disconnect();
    });
  }
}

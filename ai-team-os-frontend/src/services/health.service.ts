import { apiFetch } from "@/lib/api-client";
import type {
  DbHealthResponse,
  HealthResponse,
  RedisHealthResponse,
} from "@/types/api";

export function getApiHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health", { cache: "no-store" });
}

export function getDbHealth(): Promise<DbHealthResponse> {
  return apiFetch<DbHealthResponse>("/health/db", { cache: "no-store" });
}

export function getRedisHealth(): Promise<RedisHealthResponse> {
  return apiFetch<RedisHealthResponse>("/health/redis", { cache: "no-store" });
}

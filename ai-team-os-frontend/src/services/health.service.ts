import { apiFetch } from "@/lib/api-client";
import type { DbHealthResponse, HealthResponse } from "@/types/api";

export function getApiHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health", { cache: "no-store" });
}

export function getDbHealth(): Promise<DbHealthResponse> {
  return apiFetch<DbHealthResponse>("/health/db", { cache: "no-store" });
}

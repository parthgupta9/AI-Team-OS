import type { ApiErrorResponse } from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    statusCode: number,
    fieldErrors?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiFetchOptions extends RequestInit {
  token?: string;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { token, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);
  if (fetchOptions.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & Partial<ApiErrorResponse>)
    | null;

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload?.errors,
    );
  }

  if (!payload) {
    throw new ApiClientError("Empty response from server", response.status);
  }

  return payload;
}

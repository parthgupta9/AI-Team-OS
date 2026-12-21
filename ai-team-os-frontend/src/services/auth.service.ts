import { apiFetch } from "@/lib/api-client";
import type {
  ApiSuccess,
  LoginPayload,
  LoginResponseData,
  LogoutResponse,
  MeResponseData,
  RegisterPayload,
  RegisterResponseData,
} from "@/types/api";

export function registerUser(
  payload: RegisterPayload,
): Promise<ApiSuccess<RegisterResponseData>> {
  return apiFetch<ApiSuccess<RegisterResponseData>>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(
  payload: LoginPayload,
): Promise<ApiSuccess<LoginResponseData>> {
  return apiFetch<ApiSuccess<LoginResponseData>>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser(
  token: string,
): Promise<ApiSuccess<MeResponseData>> {
  return apiFetch<ApiSuccess<MeResponseData>>("/api/v1/auth/me", {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function logoutUser(token: string): Promise<LogoutResponse> {
  return apiFetch<LogoutResponse>("/api/v1/auth/logout", {
    method: "POST",
    token,
  });
}

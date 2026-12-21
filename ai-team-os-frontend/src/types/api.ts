export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[] | undefined>;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface HealthResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

export interface DbHealthResponse {
  success: boolean;
  database: "connected" | "disconnected";
  timestamp: string;
}

export interface RedisHealthResponse {
  success: boolean;
  redis: "connected" | "disconnected" | "unexpected_response";
  timestamp: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponseData {
  user: PublicUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  accessToken: string;
  user: PublicUser;
}

export interface MeResponseData {
  user: PublicUser;
}

export interface LogoutResponse {
  success: true;
  message: string;
}

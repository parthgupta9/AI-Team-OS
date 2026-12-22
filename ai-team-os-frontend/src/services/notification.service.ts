import { apiFetch } from "@/lib/api-client";
import type { ApiSuccess, NotificationItem } from "@/types/api";

export function listNotifications(
  token: string,
): Promise<
  ApiSuccess<{ notifications: NotificationItem[]; unreadCount: number }>
> {
  return apiFetch("/api/v1/notifications", {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function markNotificationRead(
  token: string,
  notificationId: string,
): Promise<ApiSuccess<{ notification: NotificationItem }>> {
  return apiFetch(`/api/v1/notifications/${notificationId}/read`, {
    method: "PATCH",
    token,
  });
}

export function markAllNotificationsRead(
  token: string,
): Promise<ApiSuccess<{ updatedCount: number }>> {
  return apiFetch("/api/v1/notifications/read-all", {
    method: "POST",
    token,
  });
}

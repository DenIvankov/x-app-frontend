import { axiosInstance } from "@/app/api/axiosInstance";

export type NotificationType = "follow" | "like" | "comment" | "repost";

export interface NotificationFromUser {
  id: number;
  name: string;
  email: string;
  profile?: {
    avatar?: string;
    first_name?: string;
    last_name?: string;
  };
}

export interface NotificationItem {
  id: number;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  postId?: number | null;
  fromUserId?: number | null;
  fromUser?: NotificationFromUser | null;
}

export interface NotificationsListResponse {
  notifications: NotificationItem[];
  total: number;
}

export interface NotificationsUnreadCountResponse {
  unreadCount: number;
}

export const NOTIFICATIONS_QUERY_KEY = ["notifications"] as const;
export const NOTIFICATIONS_UNREAD_QUERY_KEY = [
  "notifications",
  "unread-count",
] as const;

export async function getNotifications() {
  const response = await axiosInstance.get<NotificationsListResponse>(
    "/notifications",
  );
  return response.data;
}

export async function getNotificationsUnreadCount() {
  const response = await axiosInstance.get<NotificationsUnreadCountResponse>(
    "/notifications/unread-count",
  );
  return response.data;
}

export async function markAllNotificationsRead() {
  await axiosInstance.post("/notifications/mark-all-read");
}

export async function markNotificationRead(notificationId: number) {
  await axiosInstance.post(`/notifications/${notificationId}/read`);
}

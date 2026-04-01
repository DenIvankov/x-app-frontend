import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import Sidebar from "@/widgets/Sidebar/SideBar";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import { TopBar } from "@/widgets/Feed";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  NOTIFICATIONS_QUERY_KEY,
  NOTIFICATIONS_UNREAD_QUERY_KEY,
  type NotificationsListResponse,
  type NotificationsUnreadCountResponse,
  type NotificationItem,
} from "@/shared/api/notificationsApi";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { formatRelativeTime } from "@/shared/lib/formatRelativeTime";

function buildNotificationText(item: NotificationItem) {
  const actor = item.fromUser;
  const firstName = actor?.profile?.first_name?.trim() || "";
  const lastName = actor?.profile?.last_name?.trim() || "";
  const actorName =
    firstName || lastName
      ? `${firstName} ${lastName}`.trim()
      : actor?.name || "Someone";

  if (item.type === "follow") return `${actorName} followed you`;
  if (item.type === "like") return `${actorName} liked your post`;
  if (item.type === "comment") return `${actorName} commented on your post`;
  if (item.type === "repost") return `${actorName} reposted your post`;
  return `${actorName} sent you an update`;
}

function Notifications() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: getNotifications,
    staleTime: 10000,
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: NOTIFICATIONS_UNREAD_QUERY_KEY,
      });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
  });

  const notifications = useMemo(
    () => (Array.isArray(data?.notifications) ? data.notifications : []),
    [data?.notifications],
  );

  const markSingleNotificationReadOptimistic = (notificationId: number) => {
    const notificationsSnapshot = queryClient.getQueryData<NotificationsListResponse>(
      NOTIFICATIONS_QUERY_KEY,
    );
    const unreadSnapshot =
      queryClient.getQueryData<NotificationsUnreadCountResponse>(
        NOTIFICATIONS_UNREAD_QUERY_KEY,
      );

    const target = notificationsSnapshot?.notifications?.find(
      (item) => item.id === notificationId,
    );
    const wasUnread = target?.isRead === false;
    if (!wasUnread) return;

    queryClient.setQueryData<NotificationsListResponse>(
      NOTIFICATIONS_QUERY_KEY,
      (old) => {
        if (!old || !Array.isArray(old.notifications)) return old;
        return {
          ...old,
          notifications: old.notifications.map((item) =>
            item.id === notificationId ? { ...item, isRead: true } : item,
          ),
        };
      },
    );

    queryClient.setQueryData<NotificationsUnreadCountResponse>(
      NOTIFICATIONS_UNREAD_QUERY_KEY,
      (old) => {
        const current =
          typeof old?.unreadCount === "number" ? old.unreadCount : 0;
        return { unreadCount: Math.max(0, current - 1) };
      },
    );

    markReadMutation.mutate(notificationId, {
      onError: () => {
        if (notificationsSnapshot) {
          queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, notificationsSnapshot);
        }
        if (unreadSnapshot) {
          queryClient.setQueryData(NOTIFICATIONS_UNREAD_QUERY_KEY, unreadSnapshot);
        }
      },
    });
  };

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />
        <div className="w-full xl:flex-1 min-w-0 border-x x-divider max-w-[600px]">
          <TopBar tabs={["Notifications"]} stretchTabs />

          <div className="border-b x-divider px-4 py-3">
            <button
              type="button"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              className="rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-semibold hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              {markAllReadMutation.isPending ? "Marking..." : "Mark all as read"}
            </button>
          </div>

          {isLoading && (
            <p className="p-4 text-sm text-neutral-500">Loading notifications...</p>
          )}
          {isError && (
            <p className="p-4 text-sm text-red-500">
              Failed to load notifications. Try refreshing the page.
            </p>
          )}

          {!isLoading && !isError && notifications.length === 0 && (
            <p className="p-4 text-sm text-neutral-500">No notifications yet.</p>
          )}

          {notifications.map((item) => {
            const avatarUrl = resolveApiAssetUrl(item.fromUser?.profile?.avatar);
            const timestamp = formatRelativeTime(item.createdAt);

            return (
              <button
                key={item.id}
                type="button"
                className={`flex w-full items-start gap-3 border-b x-divider px-4 py-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/50 ${
                  item.isRead ? "opacity-80" : ""
                }`}
                onClick={() => {
                  markSingleNotificationReadOptimistic(item.id);
                  if (item.postId) {
                    navigate(`/post/${item.postId}`);
                    return;
                  }
                  if (item.fromUser?.id) {
                    navigate(`/Profile/${item.fromUser.id}`);
                  }
                }}
              >
                <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={item.fromUser?.name || "User"}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-black dark:text-white">
                    {buildNotificationText(item)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {timestamp || "just now"}
                  </p>
                </div>
                {!item.isRead && (
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-sky-500" />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden xl:block w-[350px] pl-6 pr-2">
          <div className="sticky top-0 h-screen overflow-y-auto pt-2 pr-1 no-scrollbar">
            <div className="mb-4">
              <Search />
            </div>
            <Trends />
            <News />
            <Suggestions />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Notifications;

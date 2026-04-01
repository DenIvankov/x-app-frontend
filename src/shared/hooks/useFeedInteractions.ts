import { useCallback } from "react";
import type { QueryClient } from "@tanstack/react-query";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { toggleFavorite } from "@/shared/api/favoritesApi";
import { repostPost } from "@/shared/api/repostApi";
import { syncFavoriteInCaches } from "@/shared/lib/favoritesCache";
import {
  getInteractionPostId,
  isPostFavorited,
} from "@/shared/lib/postView";
import { usePendingMap } from "@/shared/hooks/usePendingMap";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { copyToClipboard } from "@/shared/lib/copyToClipboard";

type RepostResult = {
  reposted?: boolean;
};

type UseFeedInteractionsOptions = {
  queryClient: QueryClient;
  showMessage: (message: string) => void;
  showError: (message: string) => void;
  onRepostSuccess?: (
    response: RepostResult,
    context: { targetPostId: number; post: ApiPost },
  ) => Promise<void> | void;
};

export function useFeedInteractions({
  queryClient,
  showMessage,
  showError,
  onRepostSuccess,
}: UseFeedInteractionsOptions) {
  const { pendingMap: favoritingPostIds, setPending: setFavoritePending } =
    usePendingMap();
  const { pendingMap: repostingPostIds, setPending: setRepostPending } =
    usePendingMap();

  const handleFavoriteToggle = useCallback(
    async (post: ApiPost) => {
      if (favoritingPostIds[post.id]) return;

      const currentFavorited = isPostFavorited(post);
      const optimisticFavorited = !currentFavorited;
      setFavoritePending(post.id, true);
      syncFavoriteInCaches(queryClient, post.id, optimisticFavorited);

      try {
        const response = await toggleFavorite(post.id);
        syncFavoriteInCaches(queryClient, post.id, response.favorited);
      } catch {
        syncFavoriteInCaches(queryClient, post.id, currentFavorited);
        showError("Failed to update favorites. Please try again.");
      } finally {
        setFavoritePending(post.id, false);
      }
    },
    [favoritingPostIds, queryClient, setFavoritePending, showError],
  );

  const handleRepost = useCallback(
    async (post: ApiPost) => {
      const targetPostId = getInteractionPostId(post);
      if (repostingPostIds[targetPostId]) return;

      setRepostPending(targetPostId, true);
      try {
        const response = await repostPost(targetPostId);
        await onRepostSuccess?.(response, { targetPostId, post });
        showMessage(response.reposted ? "Reposted" : "Repost removed");
      } catch (error) {
        showError(getApiErrorMessage(error, "Failed to repost"));
      } finally {
        setRepostPending(targetPostId, false);
      }
    },
    [onRepostSuccess, repostingPostIds, setRepostPending, showError, showMessage],
  );

  const shareByPostId = useCallback(
    async (postId: number) => {
      const postUrl = `${window.location.origin}/post/${postId}`;
      try {
        await copyToClipboard(postUrl);
        showMessage("Link copied");
      } catch {
        showError("Failed to copy link");
      }
    },
    [showError, showMessage],
  );

  const sharePost = useCallback(
    async (post: ApiPost) => {
      await shareByPostId(getInteractionPostId(post));
    },
    [shareByPostId],
  );

  return {
    favoritingPostIds,
    repostingPostIds,
    handleFavoriteToggle,
    handleRepost,
    shareByPostId,
    sharePost,
  };
}

import { useState } from "react";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { Post as ApiPost } from "@/shared/api/model/post";
import {
  useCommentsControllerCreateComment,
  usePostsControllerToggleLike,
} from "@/shared/api/generated/karateAPI";
import { getPostLikesCount, isPostLikedByUser } from "@/shared/lib/postView";
import { usePendingMap } from "@/shared/hooks/usePendingMap";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

type UseFeedLikeAndReplyOptions = {
  queryClient: QueryClient;
  currentUserId?: number;
  showError: (message: string) => void;
  listQueryKey?: QueryKey;
  getPostByIdQueryKey?: (postId: number) => QueryKey;
  getCommentsByPostIdQueryKey?: (postId: number) => QueryKey;
  extraReplyInvalidateKeys?: (postId: number) => QueryKey[];
  onLikeSuccess?: (post: ApiPost) => Promise<void> | void;
  onLikeError?: (post: ApiPost) => Promise<void> | void;
  onLikeSettled?: (post: ApiPost) => Promise<void> | void;
  onReplySuccess?: (postId: number) => Promise<void> | void;
};

export function useFeedLikeAndReply({
  queryClient,
  currentUserId,
  showError,
  listQueryKey,
  getPostByIdQueryKey,
  getCommentsByPostIdQueryKey,
  extraReplyInvalidateKeys,
  onLikeSuccess,
  onLikeError,
  onLikeSettled,
  onReplySuccess,
}: UseFeedLikeAndReplyOptions) {
  const toggleLikeMutation = usePostsControllerToggleLike();
  const createCommentMutation = useCommentsControllerCreateComment();
  const { pendingMap: likingPostIds, setPending: setLikePending } =
    usePendingMap();
  const [replyingPost, setReplyingPost] = useState<ApiPost | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const handleLikeToggle = (post: ApiPost) => {
    if (likingPostIds[post.id]) return;
    setLikePending(post.id, true);

    const currentLiked = isPostLikedByUser(post, currentUserId);
    const currentCount = getPostLikesCount(post);
    const nextLiked = !currentLiked;
    const nextCount = currentCount + (nextLiked ? 1 : -1);

    const oldData = listQueryKey
      ? queryClient.getQueryData(listQueryKey)
      : undefined;

    if (listQueryKey) {
      queryClient.setQueryData(listQueryKey, (old: any) => {
        if (!Array.isArray(old?.data)) return old;
        return {
          ...old,
          data: old.data.map((p: any) =>
            p.id === post.id
              ? { ...p, currentUserLiked: nextLiked, likesCount: nextCount }
              : p,
          ),
        };
      });
    }

    toggleLikeMutation.mutate(
      { id: post.id },
      {
        onError: async () => {
          if (listQueryKey) {
            queryClient.setQueryData(listQueryKey, oldData);
          }
          await onLikeError?.(post);
        },
        onSuccess: async (response) => {
          const updatedPost = (response?.data as any)?.post;
          if (listQueryKey && updatedPost) {
            queryClient.setQueryData(listQueryKey, (old: any) => {
              if (!Array.isArray(old?.data)) return old;
              return {
                ...old,
                data: old.data.map((p: any) =>
                  p.id === post.id
                    ? {
                        ...p,
                        currentUserLiked: updatedPost.currentUserLiked,
                        likesCount: updatedPost.likesCount,
                      }
                    : p,
                ),
              };
            });
          }
          await onLikeSuccess?.(post);
        },
        onSettled: async () => {
          setLikePending(post.id, false);
          await onLikeSettled?.(post);
        },
      },
    );
  };

  const openReplyModal = (post: ApiPost) => {
    setReplyingPost(post);
    setReplyError(null);
  };

  const closeReplyModal = () => {
    setReplyingPost(null);
    setReplyError(null);
  };

  const handleReplySubmit = (value: string) => {
    if (!replyingPost) return;
    const safeValue = value.trim();
    if (!safeValue) return;

    const title =
      safeValue.length > 60 ? `${safeValue.slice(0, 57)}...` : safeValue;
    setReplyError(null);

    createCommentMutation.mutate(
      {
        postId: replyingPost.id,
        data: {
          title,
          comment: safeValue,
        },
      },
      {
        onSuccess: async () => {
          if (listQueryKey) {
            queryClient.setQueryData(listQueryKey, (old: any) => {
              if (!Array.isArray(old?.data)) return old;
              return {
                ...old,
                data: old.data.map((post: any) =>
                  post.id === replyingPost.id
                    ? {
                        ...post,
                        commentsCount:
                          typeof post.commentsCount === "number"
                            ? post.commentsCount + 1
                            : 1,
                      }
                    : post,
                ),
              };
            });
          }

          if (listQueryKey) {
            await queryClient.invalidateQueries({ queryKey: listQueryKey });
          }
          if (getPostByIdQueryKey) {
            await queryClient.invalidateQueries({
              queryKey: getPostByIdQueryKey(replyingPost.id),
            });
          }
          if (getCommentsByPostIdQueryKey) {
            await queryClient.invalidateQueries({
              queryKey: getCommentsByPostIdQueryKey(replyingPost.id),
            });
          }

          const extraKeys = extraReplyInvalidateKeys?.(replyingPost.id) ?? [];
          for (const key of extraKeys) {
            await queryClient.invalidateQueries({ queryKey: key });
          }

          await onReplySuccess?.(replyingPost.id);
          closeReplyModal();
        },
        onError: (error) => {
          const message = getApiErrorMessage(
            error,
            "Failed to add reply. Please try again.",
          );
          setReplyError(message);
          showError(message);
        },
      },
    );
  };

  return {
    likingPostIds,
    handleLikeToggle,
    replyingPost,
    replyError,
    openReplyModal,
    closeReplyModal,
    handleReplySubmit,
    isReplySubmitting: createCommentMutation.isPending,
  };
}

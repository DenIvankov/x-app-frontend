import { Post, TopBar } from "@/widgets/Feed";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import Sidebar from "@/widgets/Sidebar/SideBar";
import { IconSettings } from "@tabler/icons-react";
import { useHeadroom } from "@/shared/hooks/useHeadroom";
import {
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  useCommentsControllerCreateComment,
  usePostsControllerFindAllPosts,
  usePostsControllerToggleLike,
} from "@/shared/api/generated/karateAPI";
import type { Post as ApiPost } from "@/shared/api/model/post";
import {
  getPostAuthorHandle,
  getPostAuthorName,
  getPostCommentsCount,
  getPostCreatedAt,
  getPostLikesCount,
  getPostViewsCount,
  isPostFavorited,
  isPostLikedByUser,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toggleFavorite } from "@/shared/api/favoritesApi";
import { syncFavoriteInCaches } from "@/shared/lib/favoritesCache";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { Modal, PostPreview, ReplyInput } from "@/widgets/Feed/ReplyModal";

function Explore() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUserId = useCurrentUserId();
  const toggleLikeMutation = usePostsControllerToggleLike();
  const createCommentMutation = useCommentsControllerCreateComment();
  const { showError, snackbarNode } = useSnackbar();
  const [likingPostIds, setLikingPostIds] = useState<Record<number, boolean>>(
    {},
  );
  const [favoritingPostIds, setFavoritingPostIds] = useState<
    Record<number, boolean>
  >({});
  const [replyingPost, setReplyingPost] = useState<ApiPost | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const { data, isLoading, isError } = usePostsControllerFindAllPosts({
    query: {
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });
  const posts: ApiPost[] = Array.isArray(data?.data) ? data.data : [];

  const isPinned = useHeadroom({
    offset: 56,
    downTolerance: 18,
    upTolerance: 10,
  });

  const setLikePending = (postId: number, pending: boolean) => {
    setLikingPostIds((prev) => {
      if (pending) return { ...prev, [postId]: true };
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  };

  const handleLikeToggle = (post: ApiPost) => {
    if (likingPostIds[post.id]) return;

    const currentLiked = isPostLikedByUser(post, currentUserId);
    const currentCount = getPostLikesCount(post);
    const nextLiked = !currentLiked;
    const nextCount = currentCount + (nextLiked ? 1 : -1);

    setLikePending(post.id, true);

    const queryKey = getPostsControllerFindAllPostsQueryKey();
    const oldData = queryClient.getQueryData(queryKey);

    queryClient.setQueryData(queryKey, (old: any) => {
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

    toggleLikeMutation.mutate(
      { id: post.id },
      {
        onError: () => {
          queryClient.setQueryData(queryKey, oldData);
          setLikePending(post.id, false);
        },
        onSuccess: (response) => {
          const updatedPost = (response?.data as any)?.post;
          if (updatedPost) {
            queryClient.setQueryData(queryKey, (old: any) => {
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
          setLikePending(post.id, false);
        },
      },
    );
  };

  const setFavoritePending = (postId: number, pending: boolean) => {
    setFavoritingPostIds((prev) => {
      if (pending) return { ...prev, [postId]: true };
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  };

  const handleFavoriteToggle = async (post: ApiPost) => {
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

    createCommentMutation.mutate(
      {
        postId: replyingPost.id,
        data: {
          title,
          comment: safeValue,
        },
      },
      {
        onSuccess: () => {
          const feedKey = getPostsControllerFindAllPostsQueryKey();
          queryClient.setQueryData(feedKey, (old: any) => {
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

          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindPostByIdQueryKey(replyingPost.id),
          });
          queryClient.invalidateQueries({
            queryKey: getCommentsControllerFindCommentsByPostIdQueryKey(
              replyingPost.id,
            ),
          });

          closeReplyModal();
        },
        onError: (error) => {
          const message =
            typeof (error as any)?.response?.data?.message === "string"
              ? (error as any).response.data.message
              : Array.isArray((error as any)?.response?.data?.message)
                ? (error as any).response.data.message.join(", ")
                : "Failed to add reply. Please try again.";
          setReplyError(message);
        },
      },
    );
  };

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />

        <div
          className="
                w-full
                xl:flex-1
                min-w-0
                border-x x-divider
                max-w-[600px]
              "
        >
          <div className="sticky top-0 z-20 bg-white/40 backdrop-blur-md dark:bg-neutral-900/70 [&_.x-topbar]:bg-transparent [&_.x-topbar]:dark:bg-transparent [&_.x-topbar]:backdrop-blur-none">
            <div
              className={`
                overflow-hidden
                transition-[max-height,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
                ${isPinned ? "max-h-[120px] opacity-100" : "max-h-0 opacity-0 sm:max-h-[120px] sm:opacity-100"}
              `}
            >
              <div className="flex items-center justify-between px-5 py-1 gap-8">
                <Search />
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-300">
                  <IconSettings size={22} stroke={2} />
                </button>
              </div>
              <TopBar
                tabs={[
                  "For You",
                  "Trending",
                  "News",
                  "Sports",
                  "Entertainment",
                ]}
                stretchTabs
                scrollOnOverflow
                hideOnScroll={false}
                sticky={false}
              />
            </div>
          </div>
          {isLoading && (
            <p className="p-4 text-sm text-neutral-500">Loading posts...</p>
          )}
          {isError && (
            <p className="p-4 text-sm text-red-500">
              Failed to load posts. Try refreshing the page.
            </p>
          )}

          {!isLoading && !isError && posts.length === 0 && (
            <div className="mx-4 my-6 rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              No posts yet.
            </div>
          )}

          {posts.map((post) => (
            <Post
              key={post.id}
              postId={post.id}
              content={post.content}
              authorName={getPostAuthorName(post)}
              authorHandle={getPostAuthorHandle(post)}
              createdAt={getPostCreatedAt(post)}
              commentsCount={getPostCommentsCount(post)}
              likesCount={getPostLikesCount(post)}
              viewsCount={getPostViewsCount(post)}
              liked={isPostLikedByUser(post, currentUserId)}
              favorited={isPostFavorited(post)}
              isLiking={Boolean(likingPostIds[post.id])}
              isFavoriting={Boolean(favoritingPostIds[post.id])}
              avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
              media={parsePostMedia(post)}
              onLikeClick={() => handleLikeToggle(post)}
              onFavoriteClick={() => handleFavoriteToggle(post)}
              onCommentClick={() => openReplyModal(post)}
              onPostClick={() => navigate(`/post/${post.id}`)}
              onAuthorClick={() => {
                if (!post.user?.id) return;
                if (currentUserId && post.user.id === currentUserId) {
                  navigate("/Profile");
                  return;
                }
                navigate(`/Profile/${post.user.id}`);
              }}
            />
          ))}
        </div>
        <div
          className="
        hidden xl:block
        w-[350px]
        pl-6 pr-2
      "
        >
          <div className="sticky top-0 pt-2">
            <div className="mx-0 mt-1 mb-4 h-px bg-neutral-200 dark:bg-neutral-800" />

            <Trends />
            <News />
            <Suggestions />
          </div>
        </div>
      </div>

      <Modal isOpen={Boolean(replyingPost)} onClose={closeReplyModal}>
        {replyingPost && (
          <>
            <PostPreview
              authorName={getPostAuthorName(replyingPost)}
              authorHandle={getPostAuthorHandle(replyingPost)}
              content={replyingPost.content || ""}
              avatarUrl={resolveApiAssetUrl(replyingPost.user?.profile?.avatar)}
              media={parsePostMedia(replyingPost)}
              onAuthorClick={() => {
                if (!replyingPost.user?.id) return;
                closeReplyModal();
                if (currentUserId && replyingPost.user.id === currentUserId) {
                  navigate("/Profile");
                  return;
                }
                navigate(`/Profile/${replyingPost.user.id}`);
              }}
            />
            <ReplyInput
              onSubmit={handleReplySubmit}
              disabled={createCommentMutation.isPending}
              submitLabel={
                createCommentMutation.isPending ? "Replying..." : "Reply"
              }
            />
            {replyError && (
              <p className="px-4 pb-4 text-sm text-red-500 sm:px-5">
                {replyError}
              </p>
            )}
          </>
        )}
      </Modal>
      {snackbarNode}
    </div>
  );
}

export default Explore;

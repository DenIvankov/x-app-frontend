import { Post, TopBar } from "@/widgets/Feed";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import Sidebar from "@/widgets/Sidebar/SideBar";
import { IconSettings } from "@tabler/icons-react";
import { useHeadroom } from "@/shared/hooks/useHeadroom";
import {
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  usePostsControllerFindAllPosts,
} from "@/shared/api/generated/karateAPI";
import type { Post as ApiPost } from "@/shared/api/model/post";
import {
  getInteractionPostId,
  getPostAuthorId,
  getPostAuthorHandle,
  getPostAuthorName,
  getPostCommentsCount,
  getPostContent,
  getPostCreatedAt,
  getPostLikesCount,
  getPostRepostedByLabel,
  getPostRepostedById,
  getPostRepostsCount,
  getPostViewsCount,
  isPostFavorited,
  isPostLikedByUser,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { PostReplyModal } from "@/widgets/Feed/ReplyModal";
import { useFeedInteractions } from "@/shared/hooks/useFeedInteractions";
import { useFeedLikeAndReply } from "@/shared/hooks/useFeedLikeAndReply";

function Explore() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUserId = useCurrentUserId();
  const { showError, showMessage, snackbarNode } = useSnackbar();
  const {
    favoritingPostIds,
    repostingPostIds,
    handleFavoriteToggle,
    handleRepost,
  } = useFeedInteractions({
    queryClient,
    showMessage,
    showError,
    onRepostSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindAllPostsQueryKey(),
      });
    },
  });
  const {
    likingPostIds,
    handleLikeToggle,
    replyingPost,
    replyError,
    openReplyModal,
    closeReplyModal,
    handleReplySubmit,
    isReplySubmitting,
  } = useFeedLikeAndReply({
    queryClient,
    currentUserId,
    showError,
    listQueryKey: getPostsControllerFindAllPostsQueryKey(),
    getPostByIdQueryKey: getPostsControllerFindPostByIdQueryKey,
    getCommentsByPostIdQueryKey: getCommentsControllerFindCommentsByPostIdQueryKey,
  });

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
                overflow-visible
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
              content={getPostContent(post)}
              authorName={getPostAuthorName(post)}
              authorHandle={getPostAuthorHandle(post)}
              repostedBy={getPostRepostedByLabel(post)}
              createdAt={getPostCreatedAt(post)}
              commentsCount={getPostCommentsCount(post)}
              likesCount={getPostLikesCount(post)}
              repostsCount={getPostRepostsCount(post)}
              viewsCount={getPostViewsCount(post)}
              liked={isPostLikedByUser(post, currentUserId)}
              favorited={isPostFavorited(post)}
              isLiking={Boolean(likingPostIds[post.id])}
              isFavoriting={Boolean(favoritingPostIds[post.id])}
              isReposting={Boolean(repostingPostIds[getInteractionPostId(post)])}
              avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
              media={parsePostMedia(post)}
              onLikeClick={() => handleLikeToggle(post)}
              onFavoriteClick={() => handleFavoriteToggle(post)}
              onRepostClick={() => handleRepost(post)}
              onCommentClick={() => openReplyModal(post)}
              onPostClick={() => navigate(`/post/${getInteractionPostId(post)}`)}
              onAuthorClick={() => {
                const authorId = getPostAuthorId(post);
                if (!authorId) return;
                if (currentUserId && authorId === currentUserId) {
                  navigate("/Profile");
                  return;
                }
                navigate(`/Profile/${authorId}`);
              }}
              onRepostedByClick={() => {
                const reposterId = getPostRepostedById(post);
                if (!reposterId) return;
                if (currentUserId && reposterId === currentUserId) {
                  navigate("/Profile");
                  return;
                }
                navigate(`/Profile/${reposterId}`);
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
          <div className="sticky top-0 h-screen overflow-y-auto pt-2 pr-1 no-scrollbar">
            <div className="mx-0 mt-1 mb-4 h-px bg-neutral-200 dark:bg-neutral-800" />

            <Trends />
            <News />
            <Suggestions />
          </div>
        </div>
      </div>

      <PostReplyModal
        post={replyingPost}
        currentUserId={currentUserId}
        error={replyError}
        isSubmitting={isReplySubmitting}
        onClose={closeReplyModal}
        onSubmit={handleReplySubmit}
        onOpenProfile={(userId) => {
          if (currentUserId && userId === currentUserId) {
            navigate("/Profile");
            return;
          }
          navigate(`/Profile/${userId}`);
        }}
      />
      {snackbarNode}
    </div>
  );
}

export default Explore;

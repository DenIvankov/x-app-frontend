import { Post as FeedPost, PostBox, TopBar } from "@/widgets/Feed";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import {
  getInteractionPostId,
  getPostAuthorHandle,
  getPostAuthorId,
  getPostAuthorName,
  getPostCommentsCount,
  getPostContent,
  getPostCreatedAt,
  getPostRepostedById,
  getPostRepostedByLabel,
  getPostRepostsCount,
  getPostViewsCount,
  isPostFavorited,
  parsePostMedia,
} from "@/shared/lib/postView";
import { HomeFeedSkeleton } from "./HomeFeedSkeleton";

type HomeFeedColumnProps = {
  activeFeedTab: number;
  onChangeFeedTab: (index: number) => void;
  isFeedLoading: boolean;
  isFeedError: boolean;
  selectedTrend: string | null;
  onClearTrend: () => void;
  filteredPosts: ApiPost[];
  visiblePosts: ApiPost[];
  hasMorePosts: boolean;
  onLoadMore: () => void;
  currentUserId?: number;
  likingPostIds: Record<number, boolean>;
  favoritingPostIds: Record<number, boolean>;
  repostingPostIds: Record<number, boolean>;
  updatingPostId: number | null;
  deletingPostId: number | null;
  isUpdatingPending: boolean;
  isDeletingPending: boolean;
  resolveLikeState: (post: ApiPost) => { liked: boolean; count: number };
  onEditPost: (post: ApiPost) => void;
  onDeletePost: (post: ApiPost) => void;
  onLikeToggle: (post: ApiPost) => void;
  onFavoriteToggle: (post: ApiPost) => void;
  onRepost: (post: ApiPost) => void;
  onShare: (postId: number) => void;
  onOpenReply: (post: ApiPost) => void;
  onOpenPost: (postId: number) => void;
  onOpenProfile: (userId: number) => void;
};

export function HomeFeedColumn({
  activeFeedTab,
  onChangeFeedTab,
  isFeedLoading,
  isFeedError,
  selectedTrend,
  onClearTrend,
  filteredPosts,
  visiblePosts,
  hasMorePosts,
  onLoadMore,
  currentUserId,
  likingPostIds,
  favoritingPostIds,
  repostingPostIds,
  updatingPostId,
  deletingPostId,
  isUpdatingPending,
  isDeletingPending,
  resolveLikeState,
  onEditPost,
  onDeletePost,
  onLikeToggle,
  onFavoriteToggle,
  onRepost,
  onShare,
  onOpenReply,
  onOpenPost,
  onOpenProfile,
}: HomeFeedColumnProps) {
  return (
    <div
      className="
            w-full
            xl:flex-1
            min-w-0
            border-x x-divider
            max-w-[600px]
          "
    >
      <TopBar
        tabs={["For you", "Following"]}
        stretchTabs
        activeTabIndex={activeFeedTab}
        onTabChange={onChangeFeedTab}
      />

      <PostBox />

      {isFeedLoading && <HomeFeedSkeleton />}
      {isFeedError && (
        <p className="p-4 text-sm text-red-500">
          Failed to load posts. Try refreshing the page.
        </p>
      )}

      {selectedTrend && (
        <div className="border-b x-divider p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              Filter: <span className="font-semibold">#{selectedTrend}</span>
            </p>
            <button
              type="button"
              onClick={onClearTrend}
              className="text-xs font-semibold text-sky-500 hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {!isFeedLoading && !isFeedError && filteredPosts.length === 0 && (
        <p className="p-4 text-sm text-neutral-500">No posts yet.</p>
      )}

      {visiblePosts.map((post) => {
        const likeState = resolveLikeState(post);

        return (
          <FeedPost
            key={post.id}
            postId={post.id}
            content={getPostContent(post)}
            authorName={getPostAuthorName(post)}
            authorHandle={getPostAuthorHandle(post)}
            repostedBy={getPostRepostedByLabel(post)}
            createdAt={getPostCreatedAt(post)}
            commentsCount={getPostCommentsCount(post)}
            likesCount={likeState.count}
            repostsCount={getPostRepostsCount(post)}
            viewsCount={getPostViewsCount(post)}
            liked={likeState.liked}
            favorited={isPostFavorited(post)}
            isLiking={Boolean(likingPostIds[post.id])}
            isFavoriting={Boolean(favoritingPostIds[post.id])}
            isReposting={Boolean(repostingPostIds[getInteractionPostId(post)])}
            avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
            media={parsePostMedia(post)}
            canManage={Boolean(currentUserId && post.user?.id === currentUserId)}
            isUpdating={updatingPostId === post.id && isUpdatingPending}
            isDeleting={deletingPostId === post.id && isDeletingPending}
            onEdit={() => onEditPost(post)}
            onDelete={() => onDeletePost(post)}
            onLikeClick={() => onLikeToggle(post)}
            onFavoriteClick={() => onFavoriteToggle(post)}
            onRepostClick={() => onRepost(post)}
            onShareClick={() => onShare(getInteractionPostId(post))}
            onCommentClick={() => onOpenReply(post)}
            onPostClick={() => onOpenPost(getInteractionPostId(post))}
            onAuthorClick={() => {
              const authorId = getPostAuthorId(post);
              if (!authorId) return;
              onOpenProfile(authorId);
            }}
            onRepostedByClick={() => {
              const reposterId = getPostRepostedById(post);
              if (!reposterId) return;
              onOpenProfile(reposterId);
            }}
          />
        );
      })}

      {!isFeedLoading && !isFeedError && hasMorePosts && (
        <div className="border-b x-divider p-4">
          <button
            type="button"
            onClick={onLoadMore}
            className="w-full rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            Show more
          </button>
        </div>
      )}
    </div>
  );
}

import { Post } from "@/widgets/Feed";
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
  getPostLikesCount,
  getPostRepostedById,
  getPostRepostedByLabel,
  getPostRepostsCount,
  getPostViewsCount,
  isPostFavorited,
  isPostLikedByUser,
  parsePostMedia,
} from "@/shared/lib/postView";

type ProfilePostsSectionProps = {
  activeLoading: boolean;
  activePosts: ApiPost[];
  viewerUserId?: number;
  likingPostIds: Record<number, boolean>;
  favoritingPostIds: Record<number, boolean>;
  repostingPostIds: Record<number, boolean>;
  deletingPostIds: Record<number, boolean>;
  onLikeToggle: (post: ApiPost) => void;
  onFavoriteToggle: (post: ApiPost) => void;
  onRepost: (post: ApiPost) => void;
  onReplyOpen: (post: ApiPost) => void;
  onShare: (post: ApiPost) => void;
  onDelete: (post: ApiPost) => void;
  onOpenPost: (postId: number) => void;
  onOpenProfile: (userId: number) => void;
};

export function ProfilePostsSection({
  activeLoading,
  activePosts,
  viewerUserId,
  likingPostIds,
  favoritingPostIds,
  repostingPostIds,
  deletingPostIds,
  onLikeToggle,
  onFavoriteToggle,
  onRepost,
  onReplyOpen,
  onShare,
  onDelete,
  onOpenPost,
  onOpenProfile,
}: ProfilePostsSectionProps) {
  if (activeLoading) {
    return <p className="p-4 text-sm text-neutral-500">Loading posts...</p>;
  }

  if (activePosts.length === 0) {
    return <p className="p-4 text-sm text-neutral-500">No posts yet.</p>;
  }

  return (
    <>
      {activePosts.map((post) => (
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
          liked={isPostLikedByUser(post, viewerUserId)}
          favorited={isPostFavorited(post)}
          isLiking={Boolean(likingPostIds[post.id])}
          isFavoriting={Boolean(favoritingPostIds[post.id])}
          isReposting={Boolean(repostingPostIds[getInteractionPostId(post)])}
          isDeleting={Boolean(deletingPostIds[post.id])}
          avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
          media={parsePostMedia(post)}
          canManage={Boolean(viewerUserId && post.user?.id === viewerUserId)}
          onPostClick={() => onOpenPost(getInteractionPostId(post))}
          onLikeClick={() => onLikeToggle(post)}
          onFavoriteClick={() => onFavoriteToggle(post)}
          onRepostClick={() => onRepost(post)}
          onCommentClick={() => onReplyOpen(post)}
          onShareClick={() => onShare(post)}
          onDelete={() => onDelete(post)}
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
      ))}
    </>
  );
}

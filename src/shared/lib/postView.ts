import type { Post as ApiPost } from "@/shared/api/model/post";
import type { Comment as ApiComment } from "@/shared/api/model/comment";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";
import type { PostCommentView } from "@/widgets/PostDetails";

export function getPostAuthorName(post: ApiPost) {
  const profile = post.user?.profile;
  const firstName = profile?.first_name?.trim() || "";
  const lastName = profile?.last_name?.trim() || "";

  if (firstName || lastName) {
    return `${firstName} ${lastName}`.trim();
  }

  return post.user?.name || "User";
}

export function getPostAuthorHandle(post: ApiPost) {
  if (post.user?.email) {
    return `@${post.user.email.split("@")[0]}`;
  }
  return "@user";
}

export function parsePostMedia(post: ApiPost): PostMediaItem[] {
  const candidate = (post as ApiPost & { media?: unknown }).media;
  if (!Array.isArray(candidate)) return [];

  return candidate
    .filter((item) => typeof item === "object" && item !== null)
    .map((item) => {
      const entity = item as unknown as Record<string, unknown>;
      const id = typeof entity.id === "number" ? entity.id : Number(entity.id);
      const type = entity.type === "video" ? "video" : "image";
      const url = resolveApiAssetUrl(entity.url) || "";
      const mimeType =
        typeof entity.mimeType === "string" ? entity.mimeType : "";
      const size =
        typeof entity.size === "number"
          ? entity.size
          : typeof entity.size === "string"
            ? Number(entity.size)
            : 0;
      const order = typeof entity.order === "number" ? entity.order : 0;

      return { id, type, url, mimeType, size, order } as PostMediaItem;
    })
    .filter((item) => Number.isFinite(item.id) && item.url.length > 0);
}

export function getPostCreatedAt(post: ApiPost) {
  if (post.createdAt) {
    if (typeof post.createdAt === "number") {
      return post.createdAt > 1e12
        ? new Date(post.createdAt).toISOString()
        : new Date(post.createdAt * 1000).toISOString();
    }
    return post.createdAt;
  }
  return undefined;
}

export function getPostCommentsCount(post: ApiPost) {
  if (typeof post.commentsCount === "number") {
    return Math.max(0, Math.floor(post.commentsCount));
  }
  return Array.isArray(post.comments) ? post.comments.length : 0;
}

export function getPostLikesCount(post: ApiPost) {
  if (typeof post.likesCount === "number") {
    return Math.max(0, Math.floor(post.likesCount));
  }
  return Array.isArray(post.likes) ? post.likes.length : 0;
}

export function getPostViewsCount(post: ApiPost) {
  const withViews = post as ApiPost & { viewsCount?: unknown };
  if (typeof withViews.viewsCount === "number") {
    return Math.max(0, Math.floor(withViews.viewsCount));
  }
  return 0;
}

export function isPostLikedByUser(post: ApiPost, userId?: number) {
  if (!userId) return false;

  if (typeof post.currentUserLiked === "boolean") {
    return post.currentUserLiked;
  }

  if (!Array.isArray(post.likes)) return false;

  return post.likes.some((likeItem) => {
    if (!likeItem || typeof likeItem !== "object") return false;
    const likeEntity = likeItem as {
      user?: { id?: number | string } | null;
      user_id?: number | string;
    };

    const candidateId =
      likeEntity.user?.id !== undefined
        ? Number(likeEntity.user.id)
        : Number(likeEntity.user_id);
    return Number.isFinite(candidateId) && candidateId === userId;
  });
}

export function isPostFavorited(post: ApiPost) {
  const withFavorite = post as ApiPost & { currentUserFavorited?: unknown };
  return withFavorite.currentUserFavorited === true;
}

export function parseCommentView(comment: ApiComment): PostCommentView {
  const firstName = comment.user?.profile?.first_name?.trim() || "";
  const lastName = comment.user?.profile?.last_name?.trim() || "";
  const authorName =
    firstName || lastName
      ? `${firstName} ${lastName}`.trim()
      : comment.user?.name || "User";
  const authorHandle = comment.user?.email
    ? `@${comment.user.email.split("@")[0]}`
    : "@user";

  return {
    id: comment.id,
    content: comment.comment || "",
    createdAt: comment.createdAt,
    authorName,
    authorHandle,
    avatarUrl: resolveApiAssetUrl(comment.user?.profile?.avatar),
  };
}

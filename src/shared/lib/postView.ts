import type { Post as ApiPost } from "@/shared/api/model/post";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";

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
      const mimeType = typeof entity.mimeType === "string" ? entity.mimeType : "";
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
  const entity = post as ApiPost & {
    created_at?: unknown;
    create_at?: unknown;
    createdAt?: unknown;
    post?: {
      created_at?: unknown;
      create_at?: unknown;
      createdAt?: unknown;
    };
  };

  const raw =
    entity.created_at ??
    entity.create_at ??
    entity.createdAt ??
    entity.post?.created_at ??
    entity.post?.create_at ??
    entity.post?.createdAt;

  if (typeof raw === "number") {
    return raw > 1e12
      ? new Date(raw).toISOString()
      : new Date(raw * 1000).toISOString();
  }

  return typeof raw === "string" && raw.trim().length > 0 ? raw : undefined;
}

export function getPostCommentsCount(post: ApiPost) {
  const entity = post as ApiPost & {
    commentsCount?: unknown;
    comments_count?: unknown;
    comments?: unknown;
  };

  const directCount =
    typeof entity.commentsCount === "number"
      ? entity.commentsCount
      : typeof entity.comments_count === "number"
        ? entity.comments_count
        : typeof entity.commentsCount === "string"
          ? Number(entity.commentsCount)
          : typeof entity.comments_count === "string"
            ? Number(entity.comments_count)
            : undefined;

  if (typeof directCount === "number" && Number.isFinite(directCount)) {
    return Math.max(0, Math.floor(directCount));
  }

  const comments = entity.comments;
  return Array.isArray(comments) ? comments.length : 0;
}

export function getPostLikesCount(post: ApiPost) {
  const entity = post as ApiPost & {
    likesCount?: unknown;
    likes_count?: unknown;
    likes?: unknown;
  };

  const directCount =
    typeof entity.likesCount === "number"
      ? entity.likesCount
      : typeof entity.likes_count === "number"
        ? entity.likes_count
        : typeof entity.likesCount === "string"
          ? Number(entity.likesCount)
          : typeof entity.likes_count === "string"
            ? Number(entity.likes_count)
            : undefined;

  if (typeof directCount === "number" && Number.isFinite(directCount)) {
    return Math.max(0, Math.floor(directCount));
  }

  const likes = entity.likes;
  return Array.isArray(likes) ? likes.length : 0;
}

export function isPostLikedByUser(post: ApiPost, userId?: number) {
  const entity = post as ApiPost & {
    currentUserLiked?: unknown;
    current_user_liked?: unknown;
    isLiked?: unknown;
    is_liked?: unknown;
    liked?: unknown;
    likes?: unknown;
  };

  const directFlag =
    entity.currentUserLiked ??
    entity.current_user_liked ??
    entity.isLiked ??
    entity.is_liked ??
    entity.liked;

  if (typeof directFlag === "boolean") return directFlag;
  if (typeof directFlag === "number") return directFlag > 0;
  if (typeof directFlag === "string") {
    const normalized = directFlag.trim().toLowerCase();
    if (["true", "1", "yes"].includes(normalized)) return true;
    if (["false", "0", "no"].includes(normalized)) return false;
  }

  if (!userId) return false;

  if (!Array.isArray(entity.likes)) return false;

  return entity.likes.some((likeItem) => {
    if (!likeItem || typeof likeItem !== "object") return false;
    const likeEntity = likeItem as {
      user?: { id?: number | string } | null;
      user_id?: number | string;
    };

    const candidateId =
      likeEntity.user?.id !== undefined ? Number(likeEntity.user.id) : Number(likeEntity.user_id);
    return Number.isFinite(candidateId) && candidateId === userId;
  });
}

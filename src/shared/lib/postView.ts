import type { Post as ApiPost } from "@/shared/api/model/post";
import type { Comment as ApiComment } from "@/shared/api/model/comment";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";
import type { PostCommentView } from "@/widgets/PostDetails";

type RepostAwarePost = ApiPost & { originalPost?: ApiPost | null };

function getOriginalPost(post: ApiPost): ApiPost | null {
  const repostCandidate = (post as RepostAwarePost).originalPost;
  if (!repostCandidate || typeof repostCandidate !== "object") {
    return null;
  }
  return repostCandidate;
}

function getDisplayPost(post: ApiPost): ApiPost {
  return getOriginalPost(post) ?? post;
}

export function getPostAuthorName(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  const profile = displayPost.user?.profile;
  const firstName = profile?.first_name?.trim() || "";
  const lastName = profile?.last_name?.trim() || "";

  if (firstName || lastName) {
    return `${firstName} ${lastName}`.trim();
  }

  return displayPost.user?.name || "User";
}

export function getPostRepostedByLabel(post: ApiPost) {
  const originalPost = getOriginalPost(post);
  if (!originalPost) return "";

  const profile = post.user?.profile;
  const firstName = profile?.first_name?.trim() || "";
  const lastName = profile?.last_name?.trim() || "";

  if (firstName || lastName) {
    return `${firstName} ${lastName}`.trim();
  }

  return post.user?.name || "User";
}

export function getPostRepostedById(post: ApiPost) {
  const originalPost = getOriginalPost(post);
  if (!originalPost) return undefined;
  return post.user?.id;
}

export function getPostAuthorHandle(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  if (displayPost.user?.email) {
    return `@${displayPost.user.email.split("@")[0]}`;
  }
  return "@user";
}

export function getPostAuthorId(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  return displayPost.user?.id;
}

export function getPostContent(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  const raw = displayPost.content;
  if (typeof raw !== "string") {
    return "";
  }

  const normalized = raw.trim();
  if (!normalized) {
    return "";
  }

  const lowered = normalized.toLowerCase();
  if (lowered === "undefined" || lowered === "null") {
    return "";
  }

  return raw;
}

export function parsePostMedia(post: ApiPost): PostMediaItem[] {
  const displayPost = getDisplayPost(post);
  const candidate = (displayPost as ApiPost & { media?: unknown }).media;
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
  const displayPost = getDisplayPost(post);
  const withViews = displayPost as ApiPost & { viewsCount?: unknown };
  if (typeof withViews.viewsCount === "number") {
    return Math.max(0, Math.floor(withViews.viewsCount));
  }
  return 0;
}

export function getPostRepostsCount(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  const withReposts = displayPost as ApiPost & { repostsCount?: unknown };
  if (typeof withReposts.repostsCount === "number") {
    return Math.max(0, Math.floor(withReposts.repostsCount));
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

export function getInteractionPostId(post: ApiPost) {
  const displayPost = getDisplayPost(post);
  return displayPost.id;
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

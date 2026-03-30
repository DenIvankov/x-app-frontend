import Sidebar from "@/widgets/Sidebar/SideBar";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import { Post as FeedPost } from "@/widgets/Feed";
import {
  CommentComposer,
  CommentsList,
  PostThreadHeader,
  type PostCommentView,
} from "@/widgets/PostDetails";
import {
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  useCommentsControllerCreateComment,
  useCommentsControllerFindCommentsByPostId,
  usePostsControllerFindPostById,
  usePostsControllerToggleLike,
  useUserProfilesControllerGetMyProfile,
} from "@/shared/api/generated/karateAPI";
import type { Post as ApiPost } from "@/shared/api/model/post";
import type { Comment as ApiComment } from "@/shared/api/model/comment";
import { authService } from "@/app/api/authService";
import { decodeJwt } from "@/shared/lib/decodeJwt";
import {
  getPostAuthorHandle,
  getPostAuthorName,
  getPostCommentsCount,
  getPostCreatedAt,
  getPostLikesCount,
  isPostLikedByUser,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";

function parsePostResponse(data: unknown): ApiPost | undefined {
  if (!data || typeof data !== "object") return undefined;

  const root = data as { post?: unknown; data?: unknown };
  if (root.post && typeof root.post === "object") return root.post as ApiPost;
  if (root.data && typeof root.data === "object") {
    const nested = root.data as { post?: unknown };
    if (nested.post && typeof nested.post === "object")
      return nested.post as ApiPost;
    return root.data as ApiPost;
  }

  return data as ApiPost;
}

function parseCommentView(comment: ApiComment): PostCommentView {
  const entity = comment as ApiComment & {
    created_at?: unknown;
    createdAt?: unknown;
    user?: {
      name?: string;
      email?: string;
      profile?: { avatar?: string; first_name?: string; last_name?: string };
    };
  };

  const firstName = entity.user?.profile?.first_name?.trim() || "";
  const lastName = entity.user?.profile?.last_name?.trim() || "";
  const authorName =
    firstName || lastName
      ? `${firstName} ${lastName}`.trim()
      : entity.user?.name || "User";
  const authorHandle = entity.user?.email
    ? `@${entity.user.email.split("@")[0]}`
    : "@user";
  const createdAt =
    typeof entity.createdAt === "string"
      ? entity.createdAt
      : typeof entity.created_at === "string"
        ? entity.created_at
        : undefined;

  return {
    id: comment.id,
    content: comment.comment || "",
    createdAt,
    authorName,
    authorHandle,
    avatarUrl: resolveApiAssetUrl(entity.user?.profile?.avatar),
  };
}

function parseCommentsResponse(data: unknown): ApiComment[] {
  if (!data || typeof data !== "object") return [];
  const root = data as { comments?: unknown; data?: unknown };

  if (Array.isArray(root.comments)) return root.comments as ApiComment[];

  if (root.data && typeof root.data === "object") {
    const nested = root.data as { comments?: unknown };
    if (Array.isArray(nested.comments)) return nested.comments as ApiComment[];
  }

  if (Array.isArray(data)) return data as ApiComment[];
  return [];
}

function applyCommentsCountToPostEntity(
  post: Record<string, unknown>,
  count: number,
) {
  post.commentsCount = count;
  post.comments_count = count;
}

function patchPostsListCache(oldData: unknown, postId: number, count: number) {
  if (!oldData || typeof oldData !== "object") return oldData;

  const root = oldData as Record<string, unknown>;
  const rootData = root.data;

  if (Array.isArray(rootData)) {
    const next = rootData.map((item) => {
      if (!item || typeof item !== "object") return item;
      const entity = item as Record<string, unknown>;
      if (Number(entity.id) !== postId) return item;
      const cloned = { ...entity };
      applyCommentsCountToPostEntity(cloned, count);
      return cloned;
    });
    return { ...root, data: next };
  }

  if (rootData && typeof rootData === "object") {
    const nested = rootData as Record<string, unknown>;
    if (Array.isArray(nested.posts)) {
      const nextPosts = nested.posts.map((item) => {
        if (!item || typeof item !== "object") return item;
        const entity = item as Record<string, unknown>;
        if (Number(entity.id) !== postId) return item;
        const cloned = { ...entity };
        applyCommentsCountToPostEntity(cloned, count);
        return cloned;
      });
      return { ...root, data: { ...nested, posts: nextPosts } };
    }
  }

  return oldData;
}

function patchSinglePostCache(oldData: unknown, postId: number, count: number) {
  if (!oldData || typeof oldData !== "object") return oldData;

  const root = oldData as Record<string, unknown>;
  const rootData = root.data;
  if (!rootData || typeof rootData !== "object") return oldData;

  const entity = rootData as Record<string, unknown>;
  if (entity.post && typeof entity.post === "object") {
    const postEntity = entity.post as Record<string, unknown>;
    if (Number(postEntity.id) !== postId) return oldData;
    const clonedPost = { ...postEntity };
    applyCommentsCountToPostEntity(clonedPost, count);
    return { ...root, data: { ...entity, post: clonedPost } };
  }

  if (Number(entity.id) !== postId) return oldData;
  const cloned = { ...entity };
  applyCommentsCountToPostEntity(cloned, count);
  return { ...root, data: cloned };
}

function PostPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams();
  const postId = Number(id);
  const isValidPostId = Number.isFinite(postId) && postId > 0;

  const { data, isLoading, isError } = usePostsControllerFindPostById(postId, {
    query: {
      enabled: isValidPostId,
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });
  const {
    data: commentsData,
    isLoading: commentsLoading,
    isError: commentsError,
  } = useCommentsControllerFindCommentsByPostId(postId, {
    query: {
      enabled: isValidPostId,
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });
  const createCommentMutation = useCommentsControllerCreateComment();
  const toggleLikeMutation = usePostsControllerToggleLike();
  const { data: myProfileData } = useUserProfilesControllerGetMyProfile();
  const myAvatarUrl = resolveApiAssetUrl(myProfileData?.data.profile.avatar);
  const myUserId = myProfileData?.data.profile.user?.id;
  const tokenUserId = useMemo(() => {
    const token = authService.getToken();
    if (!token) return undefined;
    const payload = decodeJwt(token);
    const parsed = Number(payload?.sub);
    return Number.isFinite(parsed) ? parsed : undefined;
  }, []);
  const currentUserId = myUserId ?? tokenUserId;

  const [localComments, setLocalComments] = useState<PostCommentView[]>([]);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);

  const post = parsePostResponse(data?.data);
  const commentsFromServer = useMemo(
    () => parseCommentsResponse(commentsData?.data).map(parseCommentView),
    [commentsData?.data],
  );

  useEffect(() => {
    setLocalComments(commentsFromServer);
  }, [commentsFromServer]);

  useEffect(() => {
    if (!post || !isValidPostId) return;
    const count = commentsFromServer.length;

    queryClient.setQueryData(
      getPostsControllerFindAllPostsQueryKey(),
      (oldData: unknown) => patchPostsListCache(oldData, post.id, count),
    );
    queryClient.setQueryData(
      getPostsControllerFindPostByIdQueryKey(post.id),
      (oldData: unknown) => patchSinglePostCache(oldData, post.id, count),
    );
  }, [commentsFromServer, isValidPostId, post, queryClient]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/Home");
  };

  const effectiveLikeState = useMemo(() => {
    if (!post) return { liked: false, count: 0 };
    return {
      liked: isPostLikedByUser(post, currentUserId),
      count: getPostLikesCount(post),
    };
  }, [currentUserId, post]);

  const handleLikeToggle = () => {
    if (!post || isLiking) return;

    const currentLiked = effectiveLikeState.liked;
    const currentCount = effectiveLikeState.count;
    const nextLiked = !currentLiked;
    const nextCount = currentCount + (nextLiked ? 1 : -1);

    setIsLiking(true);

    const queryKey = getPostsControllerFindPostByIdQueryKey(post.id);
    const oldData = queryClient.getQueryData(queryKey);

    // Optimistic update
    queryClient.setQueryData(queryKey, (old: any) => {
      if (!old?.data) return old;
      const newData = { ...old };
      const postEntity = newData.data.post || newData.data;
      if (newData.data.post) {
        newData.data.post = {
          ...postEntity,
          currentUserLiked: nextLiked,
          likesCount: nextCount,
        };
      } else {
        newData.data = {
          ...postEntity,
          currentUserLiked: nextLiked,
          likesCount: nextCount,
        };
      }
      return newData;
    });

    // Используем только POST (toggle), без DELETE
    toggleLikeMutation.mutate(
      { id: post.id },
      {
        onError: () => {
          queryClient.setQueryData(queryKey, oldData);
          setIsLiking(false);
        },
        onSuccess: (response) => {
          // Backend возвращает { liked, likesCount } — используем эти данные
          const responseData = response?.data as
            | { liked?: boolean; likesCount?: number }
            | undefined;
          if (
            responseData?.liked !== undefined &&
            responseData?.likesCount !== undefined
          ) {
            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old?.data) return old;
              const newData = { ...old };
              const postEntity = newData.data.post || newData.data;
              if (newData.data.post) {
                newData.data.post = {
                  ...postEntity,
                  currentUserLiked: responseData.liked,
                  likesCount: responseData.likesCount,
                };
              } else {
                newData.data = {
                  ...postEntity,
                  currentUserLiked: responseData.liked,
                  likesCount: responseData.likesCount,
                };
              }
              return newData;
            });
          }
          setIsLiking(false);
        },
      },
    );
  };

  const handleCreateComment = (value: string) => {
    if (!post || !isValidPostId) return;

    const title = value.length > 60 ? `${value.slice(0, 57)}...` : value;
    setCommentError(null);

    createCommentMutation.mutate(
      {
        postId: post.id,
        data: {
          title,
          comment: value,
        },
      },
      {
        onSuccess: (response) => {
          const payload = response?.data as
            | { comment?: ApiComment; data?: { comment?: ApiComment } }
            | undefined;
          const createdComment = payload?.comment ?? payload?.data?.comment;

          if (createdComment) {
            setLocalComments((prev) => [
              ...prev,
              parseCommentView(createdComment),
            ]);
          }

          queryClient.invalidateQueries({
            queryKey: getCommentsControllerFindCommentsByPostIdQueryKey(
              post.id,
            ),
          });
          queryClient.setQueryData(
            getPostsControllerFindAllPostsQueryKey(),
            (oldData: unknown) =>
              patchPostsListCache(oldData, post.id, localComments.length + 1),
          );
          queryClient.setQueryData(
            getPostsControllerFindPostByIdQueryKey(post.id),
            (oldData: unknown) =>
              patchSinglePostCache(oldData, post.id, localComments.length + 1),
          );
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindPostByIdQueryKey(post.id),
          });
        },
        onError: (error) => {
          const message =
            typeof (error as any)?.response?.data?.message === "string"
              ? (error as any).response.data.message
              : Array.isArray((error as any)?.response?.data?.message)
                ? (error as any).response.data.message.join(", ")
                : "Failed to add reply. Please try again.";
          setCommentError(message);
        },
      },
    );
  };

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />
        <div className="w-full xl:flex-1 min-w-0 border-x x-divider max-w-[600px]">
          <PostThreadHeader onBack={handleBack} />

          {isLoading && (
            <p className="p-4 text-sm text-neutral-500">Loading post...</p>
          )}
          {isError && (
            <p className="p-4 text-sm text-red-500">
              Failed to load post. Try refreshing the page.
            </p>
          )}
          {!isLoading && !isError && !post && (
            <p className="p-4 text-sm text-neutral-500">Post not found.</p>
          )}

          {post && (
            <>
              <FeedPost
                content={post.content}
                authorName={getPostAuthorName(post)}
                authorHandle={getPostAuthorHandle(post)}
                createdAt={getPostCreatedAt(post)}
                commentsCount={
                  localComments.length || getPostCommentsCount(post)
                }
                likesCount={effectiveLikeState.count}
                liked={effectiveLikeState.liked}
                isLiking={isLiking}
                avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
                media={parsePostMedia(post)}
                onLikeClick={handleLikeToggle}
                onAuthorClick={() => {
                  if (!post.user?.id) return;
                  if (currentUserId && post.user.id === currentUserId) {
                    navigate("/Profile");
                    return;
                  }
                  navigate(`/Profile/${post.user.id}`);
                }}
              />
              <CommentComposer
                avatarUrl={myAvatarUrl}
                disabled={createCommentMutation.isPending}
                onSubmit={handleCreateComment}
              />
              {commentError && (
                <p className="px-4 py-2 text-sm text-red-500">{commentError}</p>
              )}
              {commentsError && (
                <p className="px-4 py-2 text-sm text-red-500">
                  Failed to load replies. Try refreshing the page.
                </p>
              )}
              {commentsLoading ? (
                <p className="p-4 text-sm text-neutral-500">
                  Loading replies...
                </p>
              ) : (
                <CommentsList comments={localComments} />
              )}
            </>
          )}
        </div>
        <div className="hidden xl:block w-[350px] pl-6 pr-2">
          <div className="sticky top-0 pt-2">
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

export default PostPage;

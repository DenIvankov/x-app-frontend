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
  parseCommentView,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { useFeedInteractions } from "@/shared/hooks/useFeedInteractions";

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
  const myAvatarUrl = resolveApiAssetUrl(myProfileData?.data?.profile?.avatar);
  const currentUserId = useCurrentUserId();

  const [localComments, setLocalComments] = useState<PostCommentView[]>([]);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const { showMessage, showError, snackbarNode } = useSnackbar();
  const {
    favoritingPostIds,
    repostingPostIds,
    handleFavoriteToggle: toggleFavoriteOnFeed,
    handleRepost: repostFromFeed,
    sharePost,
  } = useFeedInteractions({
    queryClient,
    showMessage,
    showError,
    onRepostSuccess: async () => {
      if (!post) return;
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindAllPostsQueryKey(),
      });
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindPostByIdQueryKey(post.id),
      });
    },
  });

  const post = (data?.data as any)?.post || data?.data;
  const commentsFromServer = useMemo(
    () => (commentsData?.data?.comments || []).map(parseCommentView),
    [commentsData?.data?.comments],
  );

  useEffect(() => {
    setLocalComments(commentsFromServer);
  }, [commentsFromServer]);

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
      return {
        ...old,
        data: {
          ...old.data,
          currentUserLiked: nextLiked,
          likesCount: nextCount,
        },
      };
    });

    toggleLikeMutation.mutate(
      { id: post.id },
      {
        onError: () => {
          queryClient.setQueryData(queryKey, oldData);
          setIsLiking(false);
        },
        onSuccess: (response) => {
          const updatedPost = (response?.data as any)?.post;
          if (updatedPost) {
            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old?.data) return old;
              return {
                ...old,
                data: {
                  ...old.data,
                  currentUserLiked: updatedPost.currentUserLiked,
                  likesCount: updatedPost.likesCount,
                },
              };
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
          const createdComment = response?.data?.comment;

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
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindPostByIdQueryKey(post.id),
          });
        },
        onError: (error) => {
          setCommentError(
            getApiErrorMessage(error, "Failed to add reply. Please try again."),
          );
        },
      },
    );
  };

  const handleFavoriteToggle = async () => {
    if (!post) return;
    await toggleFavoriteOnFeed(post);
  };

  const handleSharePost = async () => {
    if (!post) return;
    await sharePost(post);
  };

  const handleRepost = async () => {
    if (!post) return;
    await repostFromFeed(post);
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
                postId={post.id}
                content={getPostContent(post)}
                authorName={getPostAuthorName(post)}
                authorHandle={getPostAuthorHandle(post)}
                repostedBy={getPostRepostedByLabel(post)}
                createdAt={getPostCreatedAt(post)}
                commentsCount={
                  localComments.length || getPostCommentsCount(post)
                }
                likesCount={effectiveLikeState.count}
                repostsCount={getPostRepostsCount(post)}
                viewsCount={getPostViewsCount(post)}
                liked={effectiveLikeState.liked}
                favorited={isPostFavorited(post)}
                isLiking={isLiking}
                isFavoriting={Boolean(favoritingPostIds[post.id])}
                isReposting={Boolean(
                  repostingPostIds[getInteractionPostId(post)],
                )}
                avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
                media={parsePostMedia(post)}
                onLikeClick={handleLikeToggle}
                onFavoriteClick={handleFavoriteToggle}
                onRepostClick={handleRepost}
                onShareClick={handleSharePost}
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
          <div className="sticky top-0 h-screen overflow-y-auto pt-2 pr-1 no-scrollbar">
            <div className="mb-4">
              <Search />
            </div>
            <Trends />
            <News />
            <Suggestions />
          </div>
        </div>
      </div>
      {snackbarNode}
    </div>
  );
}

export default PostPage;

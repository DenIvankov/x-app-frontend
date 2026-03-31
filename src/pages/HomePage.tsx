import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import { Post as FeedPost, PostBox, TopBar } from "@/widgets/Feed";
import Sidebar from "@/widgets/Sidebar/SideBar";
import { IconPolaroid, IconX } from "@tabler/icons-react";
import {
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  useCommentsControllerCreateComment,
  usePostsControllerDeletePost,
  usePostsControllerFindAllPosts,
  usePostsControllerToggleLike,
  usePostsControllerUpdatePost,
} from "@/shared/api/generated/karateAPI";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { useNavigate } from "react-router";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";
import { Modal, PostPreview, ReplyInput } from "@/widgets/Feed/ReplyModal";
import { toggleFavorite } from "@/shared/api/favoritesApi";
import { syncFavoriteInCaches } from "@/shared/lib/favoritesCache";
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
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";

const MAX_MEDIA_FILES = 4;
const ACCEPTED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

function FeedSkeletonItem() {
  return (
    <div className="flex gap-3 p-4 border-b x-divider">
      <div className="h-10 w-10 rounded-full x-skeleton" />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <div className="h-4 w-28 rounded-full x-skeleton" />
          <div className="h-4 w-16 rounded-full x-skeleton" />
          <div className="h-4 w-8 rounded-full x-skeleton" />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-3 w-[95%] rounded-full x-skeleton" />
          <div className="h-3 w-[74%] rounded-full x-skeleton" />
          <div className="h-3 w-[58%] rounded-full x-skeleton" />
        </div>
        <div className="mt-3 h-40 w-full rounded-2xl x-skeleton" />
        <div className="mt-3 flex items-center justify-between">
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
        </div>
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div aria-hidden>
      {Array.from({ length: 4 }).map((_, index) => (
        <FeedSkeletonItem key={index} />
      ))}
    </div>
  );
}

function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = usePostsControllerFindAllPosts({
    query: {
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });

  const updatePostMutation = usePostsControllerUpdatePost();
  const deletePostMutation = usePostsControllerDeletePost();
  const toggleLikeMutation = usePostsControllerToggleLike();
  const createCommentMutation = useCommentsControllerCreateComment();
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const currentUserId = useCurrentUserId();
  const [editingPost, setEditingPost] = useState<ApiPost | null>(null);
  const [editText, setEditText] = useState("");
  const [existingMedia, setExistingMedia] = useState<PostMediaItem[]>([]);
  const [removedMediaIds, setRemovedMediaIds] = useState<number[]>([]);
  const [newMediaFiles, setNewMediaFiles] = useState<File[]>([]);
  const [editMediaError, setEditMediaError] = useState<string | null>(null);
  const [updatingPostId, setUpdatingPostId] = useState<number | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null);
  const [replyingPost, setReplyingPost] = useState<ApiPost | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [favoritingPostIds, setFavoritingPostIds] = useState<
    Record<number, boolean>
  >({});
  const [likingPostIds, setLikingPostIds] = useState<Record<number, boolean>>(
    {},
  );
  const { showMessage, showError, snackbarNode } = useSnackbar();
  const posts: ApiPost[] = Array.isArray(data?.data) ? data?.data : [];

  const currentExistingMedia = useMemo(
    () => existingMedia.filter((item) => !removedMediaIds.includes(item.id)),
    [existingMedia, removedMediaIds],
  );
  const newMediaPreviews = useMemo(
    () =>
      newMediaFiles.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    [newMediaFiles],
  );

  useEffect(() => {
    return () => {
      newMediaPreviews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [newMediaPreviews]);

  const closeEditModal = () => {
    setEditingPost(null);
    setEditText("");
    setExistingMedia([]);
    setRemovedMediaIds([]);
    setNewMediaFiles([]);
    setEditMediaError(null);
    if (editFileInputRef.current) {
      editFileInputRef.current.value = "";
    }
  };

  const handleEditPost = (post: ApiPost) => {
    setEditingPost(post);
    setEditText(post.content || "");
    setExistingMedia(parsePostMedia(post));
    setRemovedMediaIds([]);
    setNewMediaFiles([]);
    setEditMediaError(null);
    if (editFileInputRef.current) {
      editFileInputRef.current.value = "";
    }
  };

  const handleDeletePost = (post: ApiPost) => {
    const confirmed = window.confirm("Delete this post?");
    if (!confirmed) return;
    setDeletingPostId(post.id);

    deletePostMutation.mutate(
      { id: post.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
        },
        onSettled: () => {
          setDeletingPostId(null);
        },
      },
    );
  };

  const toggleRemoveExistingMedia = (mediaId: number) => {
    setRemovedMediaIds((prev) =>
      prev.includes(mediaId)
        ? prev.filter((id) => id !== mediaId)
        : [...prev, mediaId],
    );
    setEditMediaError(null);
  };

  const handleEditMediaChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    const invalid = selected.find(
      (file) => !ACCEPTED_MEDIA_TYPES.includes(file.type),
    );
    if (invalid) {
      setEditMediaError(
        "Unsupported file type. Use jpg/png/webp/mp4/webm/mov.",
      );
      if (editFileInputRef.current) editFileInputRef.current.value = "";
      return;
    }

    const maxNewFiles = MAX_MEDIA_FILES - currentExistingMedia.length;
    if (maxNewFiles <= 0) {
      setEditMediaError(
        `You can keep up to ${MAX_MEDIA_FILES} files in one post.`,
      );
      if (editFileInputRef.current) editFileInputRef.current.value = "";
      return;
    }

    setNewMediaFiles((prev) => {
      const combined = [...prev, ...selected];
      if (combined.length > maxNewFiles) {
        setEditMediaError(`You can add only ${maxNewFiles} more file(s).`);
      } else {
        setEditMediaError(null);
      }
      return combined.slice(0, maxNewFiles);
    });

    if (editFileInputRef.current) editFileInputRef.current.value = "";
  };

  const handleRemoveNewMedia = (index: number) => {
    setNewMediaFiles((prev) => prev.filter((_, i) => i !== index));
    setEditMediaError(null);
  };

  const handleSavePostEdit = () => {
    if (!editingPost) return;

    const trimmed = editText.trim();
    const finalMediaCount = currentExistingMedia.length + newMediaFiles.length;
    if (trimmed.length === 0 && finalMediaCount === 0) {
      setEditMediaError("Post cannot be empty.");
      return;
    }

    const safeContent = trimmed.length > 0 ? trimmed : " ";
    const title =
      trimmed.length > 0
        ? trimmed.length > 60
          ? `${trimmed.slice(0, 57)}...`
          : trimmed
        : "Media post";

    const formData = new FormData();
    formData.append("title", title);
    formData.append("content", safeContent);
    removedMediaIds.forEach((id) =>
      formData.append("removeMediaIds", String(id)),
    );
    newMediaFiles.forEach((file) => formData.append("media", file));

    setUpdatingPostId(editingPost.id);
    updatePostMutation.mutate(
      {
        id: editingPost.id,
        data: formData as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
          closeEditModal();
        },
        onSettled: () => {
          setUpdatingPostId(null);
        },
      },
    );
  };

  const resolveLikeState = (post: ApiPost) => {
    return {
      liked: isPostLikedByUser(post, currentUserId),
      count: getPostLikesCount(post),
    };
  };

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

    const currentLiked = resolveLikeState(post).liked;
    const currentCount = resolveLikeState(post).count;
    const nextLiked = !currentLiked;
    const nextCount = currentCount + (nextLiked ? 1 : -1);

    setLikePending(post.id, true);

    const queryKey = getPostsControllerFindAllPostsQueryKey();
    const oldData = queryClient.getQueryData(queryKey);

    // Optimistic update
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

  const handleSharePost = async (postId: number) => {
    const postUrl = `${window.location.origin}/post/${postId}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(postUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = postUrl;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      showMessage("Link copied");
    } catch {
      showError("Failed to copy link");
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
          <TopBar tabs={["For you", "Following"]} stretchTabs />

          <PostBox />

          {isLoading && <FeedSkeleton />}
          {isError && (
            <p className="p-4 text-sm text-red-500">
              Failed to load posts. Try refreshing the page.
            </p>
          )}

          {!isLoading && !isError && posts.length === 0 && (
            <p className="p-4 text-sm text-neutral-500">No posts yet.</p>
          )}

          {posts.map((post) => {
            const likeState = resolveLikeState(post);

            return (
              <FeedPost
                key={post.id}
                postId={post.id}
                content={post.content}
                authorName={getPostAuthorName(post)}
                authorHandle={getPostAuthorHandle(post)}
                createdAt={getPostCreatedAt(post)}
                commentsCount={getPostCommentsCount(post)}
                likesCount={likeState.count}
                viewsCount={getPostViewsCount(post)}
                liked={likeState.liked}
                favorited={isPostFavorited(post)}
                isLiking={Boolean(likingPostIds[post.id])}
                isFavoriting={Boolean(favoritingPostIds[post.id])}
                avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
                media={parsePostMedia(post)}
                canManage={Boolean(
                  currentUserId && post.user?.id === currentUserId,
                )}
                isUpdating={
                  updatingPostId === post.id && updatePostMutation.isPending
                }
                isDeleting={
                  deletingPostId === post.id && deletePostMutation.isPending
                }
                onEdit={() => handleEditPost(post)}
                onDelete={() => handleDeletePost(post)}
                onLikeClick={() => handleLikeToggle(post)}
                onFavoriteClick={() => handleFavoriteToggle(post)}
                onShareClick={() => handleSharePost(post.id)}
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
            );
          })}
        </div>
        <div
          className="
                hidden xl:block
                w-[350px]
                pl-6 pr-2
              "
        >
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

      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl dark:bg-neutral-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold">Edit post</h3>
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                aria-label="Close edit modal"
              >
                <IconX size={18} />
              </button>
            </div>

            <textarea
              className="w-full min-h-24 rounded-xl border border-neutral-200 bg-transparent p-3 outline-none focus:border-sky-500 dark:border-neutral-700"
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              placeholder="What's happening?"
            />

            <input
              ref={editFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
              multiple
              className="hidden"
              onChange={handleEditMediaChange}
            />

            {(existingMedia.length > 0 || newMediaPreviews.length > 0) && (
              <div className="mt-3 space-y-2">
                {existingMedia.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
                    {existingMedia.map((item) => {
                      const isMarkedForRemoval = removedMediaIds.includes(
                        item.id,
                      );

                      return (
                        <div
                          key={`existing-${item.id}`}
                          className={`relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 ${
                            isMarkedForRemoval ? "opacity-45" : ""
                          }`}
                        >
                          {item.type === "video" ? (
                            <video
                              src={item.url}
                              controls
                              playsInline
                              className="h-40 w-full object-cover"
                            />
                          ) : (
                            <img
                              src={item.url}
                              alt="Existing post media"
                              className="h-40 w-full object-cover"
                            />
                          )}
                          <button
                            type="button"
                            className="absolute right-2 top-2 rounded-full bg-black/75 px-2 py-1 text-xs font-semibold text-white hover:bg-black"
                            onClick={() => toggleRemoveExistingMedia(item.id)}
                            aria-label="Toggle existing media removal"
                          >
                            {isMarkedForRemoval ? "Undo" : "Remove"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {newMediaPreviews.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
                    {newMediaPreviews.map(({ file, previewUrl }, index) => (
                      <div
                        key={`new-${file.name}-${file.lastModified}-${index}`}
                        className="relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800"
                      >
                        {file.type.startsWith("video/") ? (
                          <video
                            src={previewUrl}
                            controls
                            playsInline
                            className="h-40 w-full object-cover"
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt={file.name}
                            className="h-40 w-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                          onClick={() => handleRemoveNewMedia(index)}
                          aria-label="Remove new media"
                        >
                          <IconX size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {removedMediaIds.length > 0 && (
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Marked for removal: {removedMediaIds.length}
              </p>
            )}

            {editMediaError && (
              <p className="mt-2 text-sm text-red-500">{editMediaError}</p>
            )}

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => editFileInputRef.current?.click()}
                className="x-button-tool rounded-full border border-neutral-200 dark:border-neutral-700"
              >
                <IconPolaroid color="#1DA1F2" stroke={2} size={20} />
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="h-9 rounded-full border border-neutral-300 px-4 text-sm font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePostEdit}
                  disabled={updatePostMutation.isPending}
                  className="x-button-primary"
                >
                  {updatePostMutation.isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {snackbarNode}
    </div>
  );
}

export default HomePage;

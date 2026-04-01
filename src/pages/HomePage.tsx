import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import Sidebar from "@/widgets/Sidebar/SideBar";
import {
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  usePostsControllerDeletePost,
  usePostsControllerFindAllPosts,
  usePostsControllerUpdatePost,
} from "@/shared/api/generated/karateAPI";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { useNavigate } from "react-router";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";
import { PostReplyModal } from "@/widgets/Feed/ReplyModal";
import { getPostLikesCount, isPostLikedByUser, parsePostMedia } from "@/shared/lib/postView";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { useFeedInteractions } from "@/shared/hooks/useFeedInteractions";
import { useFeedLikeAndReply } from "@/shared/hooks/useFeedLikeAndReply";
import { HomeEditPostModal } from "@/pages/home/components/HomeEditPostModal";
import { HomeFeedColumn } from "@/pages/home/components/HomeFeedColumn";
import {
  FOLLOWING_FEED_QUERY_KEY,
  getFollowingFeed,
} from "@/shared/api/followingFeedApi";

const MAX_MEDIA_FILES = 4;
const ACCEPTED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];
const ACCEPTED_MEDIA_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".jfif",
  ".png",
  ".webp",
  ".mp4",
  ".webm",
  ".mov",
];
const POSTS_PAGE_SIZE = 20;

function hasAcceptedMediaExtension(fileName: string) {
  const normalized = fileName.toLowerCase();
  return ACCEPTED_MEDIA_EXTENSIONS.some((ext) => normalized.endsWith(ext));
}

function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeFeedTab, setActiveFeedTab] = useState(0);
  const { data, isLoading, isError } = usePostsControllerFindAllPosts({
    query: {
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
      enabled: activeFeedTab === 0,
    },
  });
  const {
    data: followingFeedData,
    isLoading: isFollowingLoading,
    isError: isFollowingError,
  } = useQuery({
    queryKey: FOLLOWING_FEED_QUERY_KEY,
    queryFn: getFollowingFeed,
    enabled: activeFeedTab === 1,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const updatePostMutation = usePostsControllerUpdatePost();
  const deletePostMutation = usePostsControllerDeletePost();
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
  const [selectedTrend, setSelectedTrend] = useState<string | null>(null);
  const [visiblePostsCount, setVisiblePostsCount] = useState(POSTS_PAGE_SIZE);
  const { showMessage, showError, snackbarNode } = useSnackbar();
  const {
    favoritingPostIds,
    repostingPostIds,
    handleFavoriteToggle,
    handleRepost,
    shareByPostId,
  } = useFeedInteractions({
    queryClient,
    showMessage,
    showError,
    onRepostSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindAllPostsQueryKey(),
      });
      await queryClient.invalidateQueries({
        queryKey: FOLLOWING_FEED_QUERY_KEY,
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
    extraReplyInvalidateKeys: () => [FOLLOWING_FEED_QUERY_KEY],
    onLikeSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: FOLLOWING_FEED_QUERY_KEY,
      });
    },
  });
  const forYouPosts: ApiPost[] = Array.isArray(data?.data) ? data?.data : [];
  const followingPosts: ApiPost[] = Array.isArray(followingFeedData)
    ? followingFeedData
    : [];
  const posts = activeFeedTab === 1 ? followingPosts : forYouPosts;
  const isFeedLoading = activeFeedTab === 1 ? isFollowingLoading : isLoading;
  const isFeedError = activeFeedTab === 1 ? isFollowingError : isError;
  const filteredPosts = useMemo(() => {
    if (!selectedTrend) {
      return posts;
    }

    const target = `#${selectedTrend}`.toLowerCase();
    return posts.filter((post) =>
      String(post.content ?? "").toLowerCase().includes(target),
    );
  }, [posts, selectedTrend]);
  const visiblePosts = useMemo(
    () => filteredPosts.slice(0, visiblePostsCount),
    [filteredPosts, visiblePostsCount],
  );
  const hasMorePosts = visiblePostsCount < filteredPosts.length;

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

  useEffect(() => {
    setVisiblePostsCount((previous) => {
      if (filteredPosts.length <= POSTS_PAGE_SIZE) return filteredPosts.length;
      return Math.max(
        POSTS_PAGE_SIZE,
        Math.min(previous, filteredPosts.length),
      );
    });
  }, [filteredPosts.length]);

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
          queryClient.invalidateQueries({
            queryKey: FOLLOWING_FEED_QUERY_KEY,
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

    const invalid = selected.find((file) => {
      if (ACCEPTED_MEDIA_TYPES.includes(file.type)) {
        return false;
      }
      return !hasAcceptedMediaExtension(file.name);
    });
    if (invalid) {
      setEditMediaError(
        "Unsupported file type. Use jpg/jpeg/jfif/png/webp/mp4/webm/mov.",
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

    const updatePayload = {
      title,
      content: safeContent,
      removeMediaIds: removedMediaIds,
      media: newMediaFiles,
    };

    setUpdatingPostId(editingPost.id);
    updatePostMutation.mutate(
      {
        id: editingPost.id,
        data: updatePayload as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
          queryClient.invalidateQueries({
            queryKey: FOLLOWING_FEED_QUERY_KEY,
          });
          closeEditModal();
        },
        onSettled: () => {
          setUpdatingPostId(null);
        },
      },
    );
  };

  const resolveLikeState = (post: ApiPost) => ({
    liked: isPostLikedByUser(post, currentUserId),
    count: getPostLikesCount(post),
  });

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />
        <HomeFeedColumn
          activeFeedTab={activeFeedTab}
          onChangeFeedTab={setActiveFeedTab}
          isFeedLoading={isFeedLoading}
          isFeedError={isFeedError}
          selectedTrend={selectedTrend}
          onClearTrend={() => setSelectedTrend(null)}
          filteredPosts={filteredPosts}
          visiblePosts={visiblePosts}
          hasMorePosts={hasMorePosts}
          onLoadMore={() =>
            setVisiblePostsCount((previous) =>
              Math.min(previous + POSTS_PAGE_SIZE, filteredPosts.length),
            )
          }
          currentUserId={currentUserId}
          likingPostIds={likingPostIds}
          favoritingPostIds={favoritingPostIds}
          repostingPostIds={repostingPostIds}
          updatingPostId={updatingPostId}
          deletingPostId={deletingPostId}
          isUpdatingPending={updatePostMutation.isPending}
          isDeletingPending={deletePostMutation.isPending}
          resolveLikeState={resolveLikeState}
          onEditPost={handleEditPost}
          onDeletePost={handleDeletePost}
          onLikeToggle={handleLikeToggle}
          onFavoriteToggle={handleFavoriteToggle}
          onRepost={handleRepost}
          onShare={shareByPostId}
          onOpenReply={openReplyModal}
          onOpenPost={(postId) => navigate(`/post/${postId}`)}
          onOpenProfile={(userId) => {
            if (currentUserId && userId === currentUserId) {
              navigate("/Profile");
              return;
            }
            navigate(`/Profile/${userId}`);
          }}
        />
        <div
          className="
                hidden xl:block
                w-[350px]
                pl-6 pr-2
              "
        >
          <div className="sticky top-0 h-screen overflow-y-auto pt-2 pr-1 no-scrollbar">
            <div className="mb-4">
              <Search />
            </div>

            <Trends
              activeTag={selectedTrend}
              onTagClick={(tag) =>
                setSelectedTrend((prev) => (prev === tag ? null : tag))
              }
            />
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

      <HomeEditPostModal
        open={Boolean(editingPost)}
        editText={editText}
        onEditTextChange={setEditText}
        onClose={closeEditModal}
        onSave={handleSavePostEdit}
        isSaving={updatePostMutation.isPending}
        editFileInputRef={editFileInputRef}
        onEditMediaChange={handleEditMediaChange}
        existingMedia={existingMedia}
        removedMediaIds={removedMediaIds}
        newMediaPreviews={newMediaPreviews}
        onToggleRemoveExistingMedia={toggleRemoveExistingMedia}
        onRemoveNewMedia={handleRemoveNewMedia}
        editMediaError={editMediaError}
      />
      {snackbarNode}
    </div>
  );
}

export default HomePage;

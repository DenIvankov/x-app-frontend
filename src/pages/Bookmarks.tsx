import Sidebar from "@/widgets/Sidebar/SideBar";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import { Post as FeedPost, TopBar } from "@/widgets/Feed";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useState } from "react";
import type { Post as ApiPost } from "@/shared/api/model/post";
import {
  getPostAuthorHandle,
  getPostAuthorName,
  getPostCommentsCount,
  getPostCreatedAt,
  getPostLikesCount,
  getPostViewsCount,
  isPostFavorited,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { FAVORITE_POSTS_QUERY_KEY, getFavoritePosts, toggleFavorite } from "@/shared/api/favoritesApi";
import { syncFavoriteInCaches } from "@/shared/lib/favoritesCache";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";

function Bookmarks() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUserId = useCurrentUserId();
  const { showMessage, showError, snackbarNode } = useSnackbar();
  const [favoritingPostIds, setFavoritingPostIds] = useState<
    Record<number, boolean>
  >({});

  const { data, isLoading, isError } = useQuery({
    queryKey: FAVORITE_POSTS_QUERY_KEY,
    queryFn: getFavoritePosts,
    staleTime: 15000,
  });

  const posts = Array.isArray(data) ? (data as ApiPost[]) : [];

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

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />
        <div className="w-full xl:flex-1 min-w-0 border-x x-divider max-w-[600px]">
          <TopBar tabs={["Bookmarks"]} stretchTabs />

          {isLoading && (
            <p className="p-4 text-sm text-neutral-500">Loading bookmarks...</p>
          )}
          {isError && (
            <p className="p-4 text-sm text-red-500">
              Failed to load bookmarks. Try refreshing the page.
            </p>
          )}

          {!isLoading && !isError && posts.length === 0 && (
            <p className="p-4 text-sm text-neutral-500">
              No favorite posts yet.
            </p>
          )}

          {posts.map((post) => (
            <FeedPost
              key={post.id}
              postId={post.id}
              content={post.content}
              authorName={getPostAuthorName(post)}
              authorHandle={getPostAuthorHandle(post)}
              createdAt={getPostCreatedAt(post)}
              commentsCount={getPostCommentsCount(post)}
              likesCount={getPostLikesCount(post)}
              viewsCount={getPostViewsCount(post)}
              favorited={isPostFavorited(post)}
              isFavoriting={Boolean(favoritingPostIds[post.id])}
              avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
              media={parsePostMedia(post)}
              onFavoriteClick={() => handleFavoriteToggle(post)}
              onShareClick={() => handleSharePost(post.id)}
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
          ))}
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
      {snackbarNode}
    </div>
  );
}

export default Bookmarks;

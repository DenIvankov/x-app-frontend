import Sidebar from "@/widgets/Sidebar/SideBar";
import { News, Search, Suggestions, Trends } from "@/widgets/RightPanel";
import { Post as FeedPost, TopBar } from "@/widgets/Feed";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import type { Post as ApiPost } from "@/shared/api/model/post";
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
  getPostRepostsCount,
  getPostViewsCount,
  isPostFavorited,
  parsePostMedia,
} from "@/shared/lib/postView";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { FAVORITE_POSTS_QUERY_KEY, getFavoritePosts } from "@/shared/api/favoritesApi";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { useFeedInteractions } from "@/shared/hooks/useFeedInteractions";

function Bookmarks() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUserId = useCurrentUserId();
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
        queryKey: FAVORITE_POSTS_QUERY_KEY,
      });
    },
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: FAVORITE_POSTS_QUERY_KEY,
    queryFn: getFavoritePosts,
    staleTime: 15000,
  });

  const posts = Array.isArray(data) ? (data as ApiPost[]) : [];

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
              content={getPostContent(post)}
              authorName={getPostAuthorName(post)}
              authorHandle={getPostAuthorHandle(post)}
              repostedBy={getPostRepostedByLabel(post)}
              createdAt={getPostCreatedAt(post)}
              commentsCount={getPostCommentsCount(post)}
              likesCount={getPostLikesCount(post)}
              repostsCount={getPostRepostsCount(post)}
              viewsCount={getPostViewsCount(post)}
              favorited={isPostFavorited(post)}
              isFavoriting={Boolean(favoritingPostIds[post.id])}
              isReposting={Boolean(repostingPostIds[getInteractionPostId(post)])}
              avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
              media={parsePostMedia(post)}
              onFavoriteClick={() => handleFavoriteToggle(post)}
              onRepostClick={() => handleRepost(post)}
              onShareClick={() => shareByPostId(getInteractionPostId(post))}
              onPostClick={() => navigate(`/post/${getInteractionPostId(post)}`)}
              onAuthorClick={() => {
                const authorId = getPostAuthorId(post);
                if (!authorId) return;
                if (currentUserId && authorId === currentUserId) {
                  navigate("/Profile");
                  return;
                }
                navigate(`/Profile/${authorId}`);
              }}
            />
          ))}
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

export default Bookmarks;

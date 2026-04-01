import { IconUser } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { usePostsControllerFindAllPosts } from "@/shared/api/generated/karateAPI";
import { followUser, getIsFollowing, unfollowUser } from "@/shared/api/followApi";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { getPostAuthorName } from "@/shared/lib/postView";
import { extractPostsPayload } from "@/shared/lib/extractPostsPayload";

type SuggestedUser = {
  id: number;
  name: string;
  handle: string;
  avatarUrl?: string;
  postsCount: number;
  commentsUnderPosts: number;
  score: number;
};

export function Suggestions() {
  const navigate = useNavigate();
  const currentUserId = useCurrentUserId();
  const { data } = usePostsControllerFindAllPosts({
    query: {
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  });

  const [followingMap, setFollowingMap] = useState<Record<number, boolean>>({});
  const [pendingMap, setPendingMap] = useState<Record<number, boolean>>({});

  const posts: ApiPost[] = useMemo(() => {
    return extractPostsPayload(data?.data as ApiPost[] | { posts?: ApiPost[]; data?: ApiPost[] } | undefined);
  }, [data?.data]);

  const rankedCandidates = useMemo(() => {
    const stats = new Map<number, SuggestedUser>();

    for (const post of posts) {
      const authorId = post.user?.id;
      if (!authorId) continue;
      if (currentUserId && authorId === currentUserId) continue;

      const current = stats.get(authorId) ?? {
        id: authorId,
        name: getPostAuthorName(post),
        handle: post.user?.email ? `@${post.user.email.split("@")[0]}` : "@user",
        avatarUrl: resolveApiAssetUrl(post.user?.profile?.avatar),
        postsCount: 0,
        commentsUnderPosts: 0,
        score: 0,
      };

      const commentsCount =
        typeof post.commentsCount === "number"
          ? Math.max(0, Math.floor(post.commentsCount))
          : Array.isArray(post.comments)
            ? post.comments.length
            : 0;

      current.postsCount += 1;
      current.commentsUnderPosts += commentsCount;
      stats.set(authorId, current);
    }

    return Array.from(stats.values())
      .map((item) => ({
        ...item,
        score: item.postsCount * 3 + item.commentsUnderPosts * 2,
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.commentsUnderPosts !== a.commentsUnderPosts) {
          return b.commentsUnderPosts - a.commentsUnderPosts;
        }
        return b.postsCount - a.postsCount;
      });
  }, [currentUserId, posts]);

  const visibleSuggestions = useMemo(
    () =>
      rankedCandidates
        .filter((item) => !followingMap[item.id])
        .slice(0, 3),
    [followingMap, rankedCandidates],
  );

  useEffect(() => {
    if (!currentUserId || rankedCandidates.length === 0) return;

    let cancelled = false;

    Promise.all(
      rankedCandidates.map(async (item) => ({
        id: item.id,
        isFollowing: await getIsFollowing(item.id),
      })),
    )
      .then((rows) => {
        if (cancelled) return;
        setFollowingMap((prev) => {
          const next = { ...prev };
          for (const row of rows) {
            next[row.id] = row.isFollowing;
          }
          return next;
        });
      })
      .catch(() => {
        // ignore follow status loading errors for suggestions panel
      });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, rankedCandidates]);

  const setPending = (userId: number, pending: boolean) => {
    setPendingMap((prev) => {
      if (pending) return { ...prev, [userId]: true };
      const next = { ...prev };
      delete next[userId];
      return next;
    });
  };

  const handleToggleFollow = async (userId: number) => {
    if (!currentUserId || pendingMap[userId]) return;

    const prev = Boolean(followingMap[userId]);
    setPending(userId, true);
    setFollowingMap((map) => ({ ...map, [userId]: !prev }));

    try {
      if (prev) {
        await unfollowUser(userId);
      } else {
        await followUser(userId);
      }
    } catch {
      setFollowingMap((map) => ({ ...map, [userId]: prev }));
    } finally {
      setPending(userId, false);
    }
  };

  return (
    <div className="theme-surface-gray rounded-2xl py-4">
      <h3 className="text-[21px] leading-9 font-bold tracking-tight mb-3 px-4">
        Who to follow
      </h3>

      {visibleSuggestions.length === 0 && (
        <p className="px-4 pb-2 text-sm text-neutral-500">No suggestions yet.</p>
      )}

      {visibleSuggestions.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between py-2 px-4 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors duration-300"
        >
          <button
            type="button"
            onClick={() => navigate(`/Profile/${item.id}`)}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="avatar flex items-center justify-center overflow-hidden">
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <IconUser size={32} stroke={1} />
              )}
            </div>
            <div className="min-w-0 text-left">
              <p className="truncate text-[15px] leading-5 font-normal hover:underline underline-offset-2">
                {item.name}
              </p>
              <p className="truncate text-xs text-neutral-500">{item.handle}</p>
            </div>
          </button>

          <button
            type="button"
            className="x-button-follow"
            onClick={() => handleToggleFollow(item.id)}
            disabled={Boolean(pendingMap[item.id])}
          >
            {pendingMap[item.id]
              ? "..."
              : followingMap[item.id]
                ? "Unfollow"
                : "Follow"}
          </button>
        </div>
      ))}
    </div>
  );
}

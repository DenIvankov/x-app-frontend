import {
  IconHeart,
  IconHeartFilled,
  IconMessageCircle,
  IconChartLine,
  IconBookmark,
  IconBookmarkFilled,
  IconShare3,
  IconRepeat,
  IconUser,
  IconDots,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type MouseEventHandler } from "react";
import { formatRelativeTime } from "@/shared/lib/formatRelativeTime";
import { usePostView } from "@/shared/hooks/usePostView";

export interface PostMediaItem {
  id: number;
  type: "image" | "video";
  url: string;
  mimeType: string;
  size: number;
  order: number;
}

interface PostProps {
  postId?: number;
  content?: string;
  authorName?: string;
  authorHandle?: string;
  createdAt?: string;
  commentsCount?: number;
  likesCount?: number;
  repostsCount?: number;
  viewsCount?: number;
  liked?: boolean;
  isLiking?: boolean;
  avatarUrl?: string;
  media?: PostMediaItem[];
  canManage?: boolean;
  isUpdating?: boolean;
  isDeleting?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onAuthorClick?: () => void;
  onRepostedByClick?: () => void;
  onPostClick?: () => void;
  onLikeClick?: () => void;
  onCommentClick?: () => void;
  onFavoriteClick?: () => void;
  onRepostClick?: () => void;
  onShareClick?: () => void;
  favorited?: boolean;
  isFavoriting?: boolean;
  isReposting?: boolean;
  repostedBy?: string;
  hideActions?: boolean;
}

interface PostActionItem {
  icon: typeof IconMessageCircle;
  text?: string;
  bg: string;
  textcolor?: string;
  iconColor?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export function Post({
  postId,
  content = "This layout now matches X behavior with proper breakpoints and spacing.",
  authorName = "User",
  authorHandle = "@user",
  createdAt,
  commentsCount = 0,
  likesCount = 0,
  repostsCount = 0,
  viewsCount = 0,
  liked = false,
  isLiking = false,
  avatarUrl,
  media = [],
  canManage = false,
  isUpdating = false,
  isDeleting = false,
  onEdit,
  onDelete,
  onAuthorClick,
  onRepostedByClick,
  onPostClick,
  onLikeClick,
  onCommentClick,
  onFavoriteClick,
  onRepostClick,
  onShareClick,
  favorited = false,
  isFavoriting = false,
  isReposting = false,
  repostedBy = "",
  hideActions = false,
}: PostProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [displayViewsCount, setDisplayViewsCount] = useState(
    Math.max(0, Math.floor(viewsCount)),
  );
  const normalizedPostId = postId ? String(postId) : "";
  const { targetRef, serverViewsCount } = usePostView(normalizedPostId);

  useEffect(() => {
    setDisplayViewsCount(Math.max(0, Math.floor(viewsCount)));
  }, [viewsCount]);

  useEffect(() => {
    if (typeof serverViewsCount !== "number") return;
    setDisplayViewsCount(Math.max(0, Math.floor(serverViewsCount)));
  }, [serverViewsCount]);

  const postActionBar: PostActionItem[] = [
    {
      icon: IconMessageCircle,
      text: String(commentsCount),
      bg: "group-hover:bg-blue-200/50",
      textcolor: "group-hover:text-blue-500",
      onClick: onCommentClick,
    },
    {
      icon: IconHeart,
      text: String(likesCount),
      bg: "group-hover:bg-green-200/50",
      textcolor: liked ? "text-red-500" : "group-hover:text-green-500",
      iconColor: liked ? "#f43f5e" : "#706f6f",
      onClick: onLikeClick,
      disabled: isLiking,
    },
    {
      icon: IconChartLine,
      text: String(displayViewsCount),
      bg: "group-hover:bg-red-200/50",
      textcolor: "group-hover:text-red-500",
    },
    {
      icon: IconBookmark,
      bg: "group-hover:bg-blue-200/50",
      textcolor: favorited ? "text-sky-500" : undefined,
      iconColor: favorited ? "#1d9bf0" : "#706f6f",
      onClick: onFavoriteClick,
      disabled: isFavoriting,
    },
    {
      icon: IconRepeat,
      text: String(repostsCount),
      bg: "group-hover:bg-green-200/50",
      textcolor: "group-hover:text-green-500",
      iconColor: "#706f6f",
      onClick: onRepostClick,
      disabled: isReposting,
    },
    {
      icon: IconShare3,
      bg: "group-hover:bg-blue-200/50",
      onClick: onShareClick,
    },
  ];

  const safeContent = typeof content === "string" ? content : "";
  const hasMedia = media.length > 0;
  const hasText = safeContent.trim().length > 0;
  const hasManageActions = canManage && (Boolean(onEdit) || Boolean(onDelete));
  const sortedMedia = [...media].sort((a, b) => a.order - b.order);
  const timestampLabel = formatRelativeTime(createdAt);

  const handleAuthorClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    event.stopPropagation();
    onAuthorClick?.();
  };

  const handleRepostedByClick: MouseEventHandler<HTMLButtonElement> = (
    event,
  ) => {
    event.stopPropagation();
    onRepostedByClick?.();
  };

  const handleAvatarClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    event.stopPropagation();
    if (repostedBy.trim().length > 0 && onRepostedByClick) {
      onRepostedByClick();
      return;
    }
    onAuthorClick?.();
  };

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menuRef.current || menuRef.current.contains(target)) return;
      setMenuOpen(false);
    };

    document.addEventListener("mousedown", onDocumentClick);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
    };
  }, []);

  return (
    <div
      ref={targetRef}
      className={`flex gap-3 p-4 border-b x-divider x-hover-row ${
        onPostClick ? "cursor-pointer" : ""
      }`}
      onClick={onPostClick}
    >
      <button
        type="button"
        onClick={handleAvatarClick}
        className="avatar rounded-full flex items-center justify-center overflow-hidden"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={authorName}
            className="h-full w-full object-cover"
          />
        ) : (
          <IconUser size={32} stroke={1} />
        )}
      </button>

      <div className="flex-1">
        {repostedBy.trim().length > 0 && (
          <button
            type="button"
            onClick={handleRepostedByClick}
            className="mb-1 text-left text-xs text-neutral-500 hover:underline dark:text-neutral-400"
          >
            {repostedBy} reposted
          </button>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="flex gap-2 text-sm leading-5 text-neutral-500 dark:text-neutral-400">
            <button
              type="button"
              onClick={handleAuthorClick}
              className="font-semibold text-black dark:text-white"
            >
              {authorName}
            </button>
            <button type="button" onClick={handleAuthorClick}>
              {authorHandle}
            </button>
            {timestampLabel && (
              <>
                <span>·</span>
                <span>{timestampLabel}</span>
              </>
            )}
          </div>

          {hasManageActions && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="rounded-full p-1 text-neutral-500 transition-colors hover:bg-blue-100 hover:text-blue-500 dark:hover:bg-blue-900/30"
                aria-label="Post actions"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
              >
                <IconDots size={18} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-10 mt-1 w-36 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
                  {onEdit && (
                    <button
                      type="button"
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-60"
                      onClick={(event) => {
                        event.stopPropagation();
                        setMenuOpen(false);
                        onEdit();
                      }}
                      disabled={isUpdating || isDeleting}
                    >
                      {isUpdating ? "Saving..." : "Edit"}
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-neutral-100 dark:text-red-400 dark:hover:bg-neutral-800 disabled:opacity-60"
                      onClick={(event) => {
                        event.stopPropagation();
                        setMenuOpen(false);
                        onDelete();
                      }}
                      disabled={isUpdating || isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {hasText && (
          <p className="mt-1 text-[15px] leading-5 font-normal">
            {safeContent}
          </p>
        )}

        {hasMedia && (
          <div
            className={`mt-3 grid gap-1 overflow-hidden rounded-2xl ${
              sortedMedia.length === 1 ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            {sortedMedia.map((item) => (
              <div
                key={`${item.id}-${item.url}`}
                className="bg-neutral-100 dark:bg-neutral-800"
              >
                {item.type === "video" ? (
                  <video
                    src={item.url}
                    controls
                    playsInline
                    className="h-full max-h-[520px] w-full object-cover"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt="Post media"
                    loading="lazy"
                    className="h-full max-h-[520px] w-full object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {!hideActions && (
          <div className="flex justify-between mt-2">
            {postActionBar.map((item, index) => {
              const isLikeAction = index === 1;
              const isFavoriteAction = index === 3;
              const ActionIcon =
                isLikeAction && liked
                  ? IconHeartFilled
                  : isFavoriteAction && favorited
                    ? IconBookmarkFilled
                    : item.icon;
              return (
                <button
                  key={index}
                  className="group flex items-center"
                  onClick={(event) => {
                    event.stopPropagation();
                    item.onClick?.();
                  }}
                  disabled={Boolean(item.disabled)}
                >
                  <ActionIcon
                    size={38}
                    strokeWidth={1.5}
                    color={item.iconColor ?? "#706f6f"}
                    fill={
                      isLikeAction && liked
                        ? "#f43f5e"
                        : isFavoriteAction && favorited
                          ? "#1d9bf0"
                          : "none"
                    }
                    className={`p-2 rounded-full ${item.bg} transition-colors duration-300 ease-in-out`}
                  />
                  {item.text ? (
                    <span
                      className={`ml-1 text-gray-500 text-sm font-semibold ${item.textcolor}`}
                    >
                      {item.text}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

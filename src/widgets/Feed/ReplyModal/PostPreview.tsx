import { IconUser } from "@tabler/icons-react";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";

interface PostPreviewProps {
  authorName: string;
  authorHandle: string;
  content: string;
  avatarUrl?: string;
  media?: PostMediaItem[];
  onAuthorClick?: () => void;
}

function extractFirstUrl(text: string) {
  const match = text.match(/https?:\/\/\S+/i);
  return match ? match[0] : null;
}

export function PostPreview({
  authorName,
  authorHandle,
  content,
  avatarUrl,
  media = [],
  onAuthorClick,
}: PostPreviewProps) {
  const firstMedia = media[0];
  const linkInText = extractFirstUrl(content);

  return (
    <div className="px-4 pb-3 sm:px-5">
      <div className="flex gap-3">
        <div className="flex w-10 shrink-0 flex-col items-center">
          <button
            type="button"
            onClick={onAuthorClick}
            className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200 transition-opacity hover:opacity-90 dark:bg-neutral-700"
            aria-label={`Open ${authorName} profile`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={authorName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <IconUser size={24} stroke={1.5} />
              </div>
            )}
          </button>
          <div className="mt-1 h-full min-h-12 w-[2px] bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1 text-[15px] leading-5">
            <button
              type="button"
              onClick={onAuthorClick}
              className="font-bold text-black hover:underline dark:text-white"
            >
              {authorName}
            </button>
            <button
              type="button"
              onClick={onAuthorClick}
              className="text-neutral-500 hover:underline"
            >
              {authorHandle}
            </button>
          </div>

          <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-5 text-black dark:text-white">
            {content}
          </p>

          {!firstMedia && linkInText && (
            <a
              href={linkInText}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block break-all text-[15px] text-sky-500 hover:underline"
            >
              {linkInText}
            </a>
          )}

          {firstMedia && (
            <div className="mt-2 overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
              {firstMedia.type === "video" ? (
                <video
                  src={firstMedia.url}
                  controls
                  playsInline
                  className="max-h-60 w-full object-cover"
                />
              ) : (
                <img
                  src={firstMedia.url}
                  alt="Post media"
                  className="max-h-60 w-full object-cover"
                />
              )}
            </div>
          )}

          <p className="mt-2 text-[15px] text-neutral-500">
            Replying to{" "}
            <button
              type="button"
              onClick={onAuthorClick}
              className="text-sky-500 hover:underline"
            >
              {authorHandle}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

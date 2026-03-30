import { IconUser } from "@tabler/icons-react";
import { formatRelativeTime } from "@/shared/lib/formatRelativeTime";
import type { PostCommentView } from "./types";

interface CommentItemProps {
  comment: PostCommentView;
}

export function CommentItem({ comment }: CommentItemProps) {
  const timestamp = formatRelativeTime(comment.createdAt);

  return (
    <article className="border-b x-divider px-4 py-3">
      <div className="flex gap-3">
        <div className="avatar overflow-hidden rounded-full flex items-center justify-center">
          {comment.avatarUrl ? (
            <img
              src={comment.avatarUrl}
              alt={comment.authorName}
              className="h-full w-full object-cover"
            />
          ) : (
            <IconUser size={24} stroke={1.2} className="text-neutral-500" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
            <span className="font-semibold text-black dark:text-white">{comment.authorName}</span>
            <span>{comment.authorHandle}</span>
            {timestamp && (
              <>
                <span>·</span>
                <span>{timestamp}</span>
              </>
            )}
          </div>
          <p className="mt-1 whitespace-pre-wrap text-[15px] leading-5">{comment.content}</p>
        </div>
      </div>
    </article>
  );
}

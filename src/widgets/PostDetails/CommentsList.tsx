import { CommentItem } from "./CommentItem";
import type { PostCommentView } from "./types";

interface CommentsListProps {
  comments: PostCommentView[];
}

export function CommentsList({ comments }: CommentsListProps) {
  if (comments.length === 0) {
    return <p className="p-4 text-sm text-neutral-500">No replies yet.</p>;
  }

  return (
    <section>
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
    </section>
  );
}

import type { Post as ApiPost } from "@/shared/api/model/post";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import {
  getPostAuthorHandle,
  getPostAuthorId,
  getPostAuthorName,
  parsePostMedia,
} from "@/shared/lib/postView";
import { Modal } from "./Modal";
import { PostPreview } from "./PostPreview";
import { ReplyInput } from "./ReplyInput";

type PostReplyModalProps = {
  post: ApiPost | null;
  currentUserId?: number;
  error: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  onOpenProfile: (userId: number) => void;
};

export function PostReplyModal({
  post,
  currentUserId,
  error,
  isSubmitting,
  onClose,
  onSubmit,
  onOpenProfile,
}: PostReplyModalProps) {
  return (
    <Modal isOpen={Boolean(post)} onClose={onClose}>
      {post && (
        <>
          <PostPreview
            authorName={getPostAuthorName(post)}
            authorHandle={getPostAuthorHandle(post)}
            content={post.content || ""}
            avatarUrl={resolveApiAssetUrl(post.user?.profile?.avatar)}
            media={parsePostMedia(post)}
            onAuthorClick={() => {
              const authorId = getPostAuthorId(post);
              if (!authorId) return;
              onClose();
              if (currentUserId && authorId === currentUserId) {
                onOpenProfile(currentUserId);
                return;
              }
              onOpenProfile(authorId);
            }}
          />
          <ReplyInput
            onSubmit={onSubmit}
            disabled={isSubmitting}
            submitLabel={isSubmitting ? "Replying..." : "Reply"}
          />
          {error && (
            <p className="px-4 pb-4 text-sm text-red-500 sm:px-5">{error}</p>
          )}
        </>
      )}
    </Modal>
  );
}

export interface PostCommentView {
  id: number;
  content: string;
  createdAt?: string;
  authorName: string;
  authorHandle: string;
  avatarUrl?: string;
}

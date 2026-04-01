import type { Post as ApiPost } from "@/shared/api/model/post";

type PostsPayload =
  | ApiPost[]
  | {
      posts?: ApiPost[];
      data?: ApiPost[];
    };

export function extractPostsPayload(payload: PostsPayload | undefined): ApiPost[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.posts)) return payload.posts;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}

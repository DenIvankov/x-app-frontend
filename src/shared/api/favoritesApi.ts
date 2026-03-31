import { axiosInstance } from "@/app/api/axiosInstance";
import type { Post as ApiPost } from "@/shared/api/model/post";

export interface ToggleFavoriteResponse {
  favorited: boolean;
}

const FAVORITES_ENDPOINT = "/posts/favorites";

export const FAVORITE_POSTS_QUERY_KEY = ["posts", "favorites"] as const;

export async function toggleFavorite(postId: number) {
  const response = await axiosInstance.post<ToggleFavoriteResponse>(
    `/posts/${postId}/favorite`,
  );
  return response.data;
}

export async function getFavoritePosts() {
  const response = await axiosInstance.get(FAVORITES_ENDPOINT);
  const payload = response.data as
    | ApiPost[]
    | { posts?: ApiPost[]; data?: ApiPost[] }
    | undefined;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.posts)) return payload.posts;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

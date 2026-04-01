import { axiosInstance } from "@/app/api/axiosInstance";
import type { Post as ApiPost } from "@/shared/api/model/post";
import { extractPostsPayload } from "@/shared/lib/extractPostsPayload";

export const getProfileLikedPostsQueryKey = (userId: number) =>
  ["profile-feed", "liked", userId] as const;
export const getProfileRepliedPostsQueryKey = (userId: number) =>
  ["profile-feed", "replies", userId] as const;

export async function getLikedPostsByUser(userId: number) {
  const response = await axiosInstance.get<ApiPost[] | { posts?: ApiPost[]; data?: ApiPost[] }>(
    `/posts/liked-by/${userId}`,
  );
  return extractPostsPayload(response.data);
}

export async function getCommentedPostsByUser(userId: number) {
  const response = await axiosInstance.get<ApiPost[] | { posts?: ApiPost[]; data?: ApiPost[] }>(
    `/posts/commented-by/${userId}`,
  );
  return extractPostsPayload(response.data);
}

import { axiosInstance } from "@/app/api/axiosInstance";
import type { Post } from "@/shared/api/model/post";

export const FOLLOWING_FEED_QUERY_KEY = ["posts", "following-feed"] as const;

export async function getFollowingFeed() {
  const response = await axiosInstance.get<Post[]>("/posts/following");
  return response.data;
}

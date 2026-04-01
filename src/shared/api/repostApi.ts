import { axiosInstance } from "@/app/api/axiosInstance";
import type { Post as ApiPost } from "@/shared/api/model/post";

export interface RepostResponse {
  reposted?: boolean;
  originalPostId?: number;
  post?: ApiPost;
  message?: string;
}

export async function repostPost(postId: number) {
  const response = await axiosInstance.post<RepostResponse>(
    `/posts/${postId}/repost`,
  );
  return response.data;
}

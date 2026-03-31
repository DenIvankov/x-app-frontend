import { axiosInstance } from "@/app/api/axiosInstance";

export interface CountPostViewResponse {
  postId: number;
  viewsCount: number;
  message: string;
}

export async function countPostView(postId: string) {
  const response = await axiosInstance.post<CountPostViewResponse>(
    `/posts/${postId}/view`,
  );
  return response.data;
}

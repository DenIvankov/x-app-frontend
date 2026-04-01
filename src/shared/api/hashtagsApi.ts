import { axiosInstance } from "@/app/api/axiosInstance";

export interface TrendingHashtagItem {
  id: number;
  name: string;
  postsCount: number;
  firstUsedAt: string;
  score: number;
}

export interface TrendingHashtagsResponse {
  items: TrendingHashtagItem[];
  limit: number;
  hours: number;
}

export const TRENDING_HASHTAGS_QUERY_KEY = ["hashtags", "trending"] as const;

export async function getTrendingHashtags(limit = 10, hours = 6) {
  const response = await axiosInstance.get<TrendingHashtagsResponse>(
    "/hashtags/trending",
    {
      params: {
        limit,
        hours,
      },
    },
  );

  return response.data;
}

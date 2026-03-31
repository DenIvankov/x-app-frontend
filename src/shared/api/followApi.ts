import { axiosInstance } from "@/app/api/axiosInstance";

export interface FollowToggleResponse {
  success?: boolean;
  message?: string;
}

export interface IsFollowingResponse {
  isFollowing: boolean;
}

export async function followUser(userId: number) {
  const response = await axiosInstance.post<FollowToggleResponse>(
    `/follower/${userId}/follow`,
  );
  return response.data;
}

export async function unfollowUser(userId: number) {
  const response = await axiosInstance.delete<FollowToggleResponse>(
    `/follower/${userId}/follow`,
  );
  return response.data;
}

export async function getIsFollowing(userId: number) {
  const response = await axiosInstance.get<
    boolean | IsFollowingResponse | { data?: boolean | IsFollowingResponse }
  >(`/follower/${userId}/is-following`);

  const payload = response.data as
    | boolean
    | IsFollowingResponse
    | { data?: boolean | IsFollowingResponse };

  if (typeof payload === "boolean") return payload;
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    typeof payload.data === "boolean"
  ) {
    return payload.data;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "isFollowing" in payload &&
    typeof payload.isFollowing === "boolean"
  ) {
    return payload.isFollowing;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    payload.data &&
    typeof payload.data === "object"
  ) {
    const nested = payload.data as IsFollowingResponse;
    if (typeof nested.isFollowing === "boolean") return nested.isFollowing;
  }

  return false;
}

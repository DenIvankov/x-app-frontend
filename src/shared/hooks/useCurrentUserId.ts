import { useMemo } from "react";
import { authService } from "@/app/api/authService";
import { decodeJwt } from "@/shared/lib/decodeJwt";
import { useUserProfilesControllerGetMyProfile } from "@/shared/api/generated/karateAPI";

export function useCurrentUserId() {
  const { data: myProfileData } = useUserProfilesControllerGetMyProfile();
  const myUserId = myProfileData?.data.profile.user?.id;

  const tokenUserId = useMemo(() => {
    const token = authService.getToken();
    if (!token) return undefined;
    const payload = decodeJwt(token);
    const parsed = Number(payload?.sub);
    return Number.isFinite(parsed) ? parsed : undefined;
  }, []);

  return myUserId ?? tokenUserId;
}

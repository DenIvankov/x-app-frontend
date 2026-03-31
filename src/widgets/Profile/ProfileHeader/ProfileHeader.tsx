import { Post, TopBar } from "@/widgets/Feed";
import {
  IconArrowLeft,
  IconCalendarEvent,
  IconLocation,
  IconLogout,
} from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { useEffect, useMemo, useState } from "react";
import { EditProfileModal, type ProfileFormData } from "../EditProfileModal";
import { AvatarModal } from "../AvatarModal";
import {
  useFollowerControllerGetFollowers,
  useFollowerControllerGetFollowing,
  useUserProfilesControllerGetMyProfile,
  useUserProfilesControllerGetProfile,
  useUserProfilesControllerCreateProfile,
  usePostsControllerFindPostsByAuthorId,
  getUserProfilesControllerGetMyProfileQueryKey,
} from "@/shared/api/generated/karateAPI";
import { decodeJwt } from "@/shared/lib/decodeJwt";
import { authService } from "@/app/api/authService";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { authStore } from "@/app/store/authStore";
import { followUser, getIsFollowing, unfollowUser } from "@/shared/api/followApi";

interface ProfileHeaderProps {
  userId?: string;
  postsCount?: number;
  followingCount?: number;
  followersCount?: number;
}

export function ProfileHeader({
  userId,
  postsCount = 0,
  followingCount = 0,
  followersCount = 0,
}: ProfileHeaderProps) {
  const navigate = useNavigate();
  const logout = authStore((state) => state.logout);
  const [opened, { open, close }] = useDisclosure(false);
  const [avatarOpened, { open: openAvatar, close: closeAvatar }] =
    useDisclosure(false);
  const queryClient = useQueryClient();
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);

  const { data: myProfileData } = useUserProfilesControllerGetMyProfile({
    query: { enabled: true },
  });

  const currentUserId = myProfileData?.data.profile.user?.id;
  const viewedUserId = userId ? Number(userId) : undefined;
  const isOwnProfile =
    !userId || (Number.isFinite(viewedUserId) && viewedUserId === currentUserId);

  const { data: userProfileData } = useUserProfilesControllerGetProfile(
    userId ?? "",
    {
      query: { enabled: !isOwnProfile },
    },
  );

  const createProfileMutation = useUserProfilesControllerCreateProfile();

  const profile = (isOwnProfile ? myProfileData : userProfileData)?.data.profile;
  const profileUserId = Number(profile?.user?.id);

  const { data: authorPostsData } = usePostsControllerFindPostsByAuthorId(
    profileUserId || 0,
    {
      query: {
        enabled: Number.isFinite(profileUserId) && profileUserId > 0,
      },
    },
  );

  const hasProfileUserId = Number.isFinite(profileUserId) && profileUserId > 0;

  const { data: followersData } = useFollowerControllerGetFollowers(
    profileUserId || 0,
    {
      query: {
        enabled: hasProfileUserId,
      },
    },
  );

  const { data: followingData } = useFollowerControllerGetFollowing(
    profileUserId || 0,
    {
      query: {
        enabled: hasProfileUserId,
      },
    },
  );

  const resolvedPostsCount = useMemo(() => {
    const payload = authorPostsData?.data as
      | unknown[]
      | { posts?: unknown[]; data?: unknown[] }
      | undefined;

    if (Array.isArray(payload)) return payload.length;
    if (Array.isArray(payload?.posts)) return payload.posts.length;
    if (Array.isArray(payload?.data)) return payload.data.length;

    return postsCount;
  }, [authorPostsData?.data, postsCount]);

  const resolvedFollowersCount = useMemo(() => {
    const payload = followersData?.data;

    if (Array.isArray(payload?.users)) return payload.users.length;
    if (typeof payload?.total === "number") return payload.total;

    return followersCount;
  }, [followersData?.data, followersCount]);

  const resolvedFollowingCount = useMemo(() => {
    const payload = followingData?.data;

    if (Array.isArray(payload?.users)) return payload.users.length;
    if (typeof payload?.total === "number") return payload.total;

    return followingCount;
  }, [followingData?.data, followingCount]);

  const avatarUrl = resolveApiAssetUrl(profile?.avatar);
  const bannerUrl = resolveApiAssetUrl(profile?.background);

  const decodedToken = useMemo(() => {
    const token = authService.getToken();
    return token ? decodeJwt(token) : null;
  }, []);

  const name = useMemo(() => {
    const firstName = profile?.first_name || "";
    const lastName = profile?.last_name || "";

    if (firstName || lastName) {
      return `${firstName} ${lastName}`.trim();
    }

    return profile?.user?.name || decodedToken?.name || "Username";
  }, [profile, decodedToken]);

  const handle = profile?.user?.email || "@unknown";

  const joinedDate = useMemo(() => {
    const createdAt = profile?.user?.created_at;
    if (!createdAt) return null;

    try {
      const date = new Date(createdAt);
      const month = date.toLocaleString("en", { month: "long" });
      const year = date.getFullYear();
      return `Joined ${month} ${year}`;
    } catch {
      return null;
    }
  }, [profile?.user?.created_at]);

  const handleEditProfile = (data: ProfileFormData) => {
    if (!isOwnProfile) return;

    const formData = new FormData();

    if (data.firstName) formData.append("first_name", data.firstName);
    if (data.lastName) formData.append("last_name", data.lastName);
    if (data.bio) formData.append("bio", data.bio);
    if (data.location) formData.append("location", data.location);
    if (data.website) formData.append("website", data.website);
    if (data.birthDate) {
      formData.append("birth_date", new Date(data.birthDate).toISOString());
    }

    if (data.avatar) formData.append("avatar", data.avatar);
    if (data.banner) formData.append("background", data.banner);

    createProfileMutation.mutate(
      {
        data: formData as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getUserProfilesControllerGetMyProfileQueryKey(),
          });
          close();
        },
      },
    );
  };

  const defaultValues: Partial<ProfileFormData> = {
    firstName: profile?.first_name || "",
    lastName: profile?.last_name || "",
    bio: profile?.bio || "",
    location: profile?.location || "",
    website: profile?.website || "",
    birthDate: profile?.birth_date || "",
  };

  const isLoading = createProfileMutation.isPending;

  const handleBackClick = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/Home");
  };

  const handleLogoutClick = () => {
    logout();
    navigate("/login");
  };

  const handleOpenFollowing = () => {
    const basePath = isOwnProfile ? "/Profile" : `/Profile/${profileUserId}`;
    navigate(`${basePath}/following`);
  };

  const handleOpenFollowers = () => {
    const basePath = isOwnProfile ? "/Profile" : `/Profile/${profileUserId}`;
    navigate(`${basePath}/followers`);
  };

  useEffect(() => {
    if (isOwnProfile || !profileUserId) {
      setIsFollowing(false);
      return;
    }

    let isCancelled = false;

    const loadFollowState = async () => {
      try {
        const nextState = await getIsFollowing(profileUserId);
        if (!isCancelled) setIsFollowing(nextState);
      } catch {
        if (!isCancelled) setIsFollowing(false);
      }
    };

    void loadFollowState();

    return () => {
      isCancelled = true;
    };
  }, [isOwnProfile, profileUserId]);

  const handleFollowToggle = async () => {
    if (!profileUserId || isOwnProfile || isFollowLoading) return;

    setIsFollowLoading(true);
    const previous = isFollowing;
    const optimistic = !previous;
    setIsFollowing(optimistic);

    try {
      if (previous) {
        await unfollowUser(profileUserId);
      } else {
        await followUser(profileUserId);
      }
      setIsFollowing(optimistic);
    } catch {
      setIsFollowing(previous);
    } finally {
      setIsFollowLoading(false);
    }
  };

  return (
    <section className="theme-surface">
      <div className="sticky top-0 z-10 border-b x-divider bg-white/70 backdrop-blur-md dark:bg-neutral-900/70">
        <div className="flex items-center justify-between px-4 py-1">
          <div className="flex items-center gap-6 h-11">
            <button
              type="button"
              className="h-9 w-9 rounded-full transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Back"
              onClick={handleBackClick}
            >
              <IconArrowLeft size={20} stroke={2} className="mx-auto" />
            </button>
            <div>
              <h1 className="text-[20px] leading-6 font-bold">{name}</h1>
              <p className="text-[13px] leading-4 text-[#536471] dark:text-neutral-400">
                {resolvedPostsCount} posts
              </p>
            </div>
          </div>

          <button
            type="button"
            className="h-9 w-9 rounded-full transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800 text-red-500"
            aria-label="Logout"
            onClick={handleLogoutClick}
            title="Logout"
          >
            <IconLogout size={20} stroke={1.8} className="mx-auto" />
          </button>
        </div>
      </div>

      {bannerUrl ? (
        <div
          className="h-[200px] w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${bannerUrl})` }}
        />
      ) : (
        <div className="h-[200px] w-full bg-[#cfd9de] dark:bg-neutral-700" />
      )}

      <div className="px-4 pb-4">
        <div className="flex items-start justify-between">
          {avatarUrl ? (
            <button
              type="button"
              className="-mt-[68px] h-[134px] w-[134px] rounded-full border-4 border-white dark:border-neutral-900 overflow-hidden hover:opacity-90 transition-opacity cursor-pointer p-0"
              style={{
                backgroundImage: `url(${avatarUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
              onClick={openAvatar}
            />
          ) : (
            <div className="-mt-[68px] h-[134px] w-[134px] rounded-full border-4 border-white dark:border-neutral-900 bg-[#c21869] flex items-center justify-center">
              <span className="text-white text-4xl font-bold">
                {name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {isOwnProfile ? (
            <button
              type="button"
              className="mt-3 h-9 rounded-full border border-[#cfd9de] px-4 text-[17px] leading-5 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800 font-semibold"
              onClick={open}
            >
              Edit profile
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFollowToggle}
              disabled={isFollowLoading}
              className={`mt-3 h-9 rounded-full px-4 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed ${
                isFollowing
                  ? "border border-[#cfd9de] text-black hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800"
                  : "bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-300"
              }`}
            >
              {isFollowLoading
                ? "Loading..."
                : isFollowing
                  ? "Following"
                  : "Follow"}
            </button>
          )}
        </div>

        <div className="mt-3">
          <h2 className="text-[20px] leading-9 font-extrabold tracking-tight">
            {name}
          </h2>
          <p className="text-md leading-6 text-gray-600 dark:text-neutral-400">
            {handle}
          </p>
        </div>

        {profile?.bio && (
          <div className="mt-3 text-gray-900 dark:text-white">{profile.bio}</div>
        )}

        {(profile?.location || joinedDate) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600 dark:text-neutral-400">
            {profile?.location && (
              <div className="flex items-center gap-1">
                <IconLocation size={18} stroke={2} />
                <span className="text-md leading-6">{profile.location}</span>
              </div>
            )}
            {joinedDate && (
              <div className="flex items-center gap-1">
                <IconCalendarEvent size={18} stroke={2} />
                <span className="text-md leading-6">{joinedDate}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center gap-5 text-md leading-6">
          <button
            type="button"
            onClick={handleOpenFollowing}
            className="hover:underline hover:underline-offset-2 hover:decoration-1"
          >
            <span className="font-semibold text-black dark:text-white">
              {resolvedFollowingCount}
            </span>{" "}
            <span className="text-[#536471] dark:text-neutral-400">Following</span>
          </button>
          <button
            type="button"
            onClick={handleOpenFollowers}
            className="hover:underline hover:underline-offset-2 hover:decoration-1"
          >
            <span className="font-semibold text-black dark:text-white">
              {resolvedFollowersCount}
            </span>{" "}
            <span className="text-[#536471] dark:text-neutral-400">Followers</span>
          </button>
        </div>
      </div>

      <div>
        <TopBar
          tabs={["Posts", "Replies", "Highlights", "Articles", "Media", "Likes"]}
          stretchTabs={false}
          scrollOnOverflow
          hideOnScroll={false}
        />
      </div>

      <Post />
      <Post />
      <Post />
      <Post />
      <Post />
      <Post />

      {isOwnProfile && (
        <EditProfileModal
          opened={opened}
          onClose={close}
          onSubmit={handleEditProfile}
          defaultValues={defaultValues}
          isLoading={isLoading}
          avatarUrl={avatarUrl}
          bannerUrl={bannerUrl}
        />
      )}

      <AvatarModal
        opened={avatarOpened}
        onClose={closeAvatar}
        avatarUrl={avatarUrl}
        name={name}
      />
    </section>
  );
}

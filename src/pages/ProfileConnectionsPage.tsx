import { Search, Suggestions, Trends } from "@/widgets/RightPanel";
import Sidebar from "@/widgets/Sidebar/SideBar";
import {
  useFollowerControllerGetFollowers,
  useFollowerControllerGetFollowing,
  useUserProfilesControllerGetMyProfile,
  useUserProfilesControllerGetProfile,
} from "@/shared/api/generated/karateAPI";
import type { FollowerUserListItemDto } from "@/shared/api/model/followerUserListItemDto";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { followUser, unfollowUser } from "@/shared/api/followApi";
import { IconArrowLeft, IconUser } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";

interface ProfileConnectionsPageProps {
  tab: "followers" | "following";
}

interface ConnectionUser {
  id: number;
  name: string;
  handle: string;
  bio?: string;
  avatarUrl?: string;
  isFollowing: boolean;
}

function toOptionalString(value: unknown) {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (
    value &&
    typeof value === "object" &&
    "url" in (value as Record<string, unknown>) &&
    typeof (value as Record<string, unknown>).url === "string"
  ) {
    return String((value as Record<string, unknown>).url);
  }
  return undefined;
}

function toConnectionUsers(users: FollowerUserListItemDto[]): ConnectionUser[] {
  return users.map((user) => {
    const handleBase = user.email?.split("@")[0] || `user${user.id}`;
    const avatarRaw = toOptionalString(user.avatar);
    const bio = toOptionalString(user.bio);

    return {
      id: user.id,
      name: user.name || "User",
      handle: handleBase.startsWith("@") ? handleBase : `@${handleBase}`,
      bio,
      avatarUrl: resolveApiAssetUrl(avatarRaw),
      isFollowing: Boolean(user.isFollowing),
    };
  });
}

function ConnectionRow({
  user,
  isCurrentUser,
  isFollowing,
  isPending,
  onUserClick,
  onToggleFollow,
}: {
  user: ConnectionUser;
  isCurrentUser: boolean;
  isFollowing: boolean;
  isPending: boolean;
  onUserClick: (userId: number) => void;
  onToggleFollow: (userId: number) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b x-divider px-4 py-3">
      <button
        type="button"
        onClick={() => onUserClick(user.id)}
        className="flex min-w-0 flex-1 items-start gap-3 text-left"
      >
        <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <IconUser size={22} stroke={1.6} />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-black dark:text-white">
            {user.name}
          </p>
          <p className="truncate text-[15px] text-[#536471] dark:text-neutral-400">
            {user.handle}
          </p>
          {user.bio && (
            <p className="mt-1 line-clamp-2 text-[15px] leading-5 text-black dark:text-white">
              {user.bio}
            </p>
          )}
        </div>
      </button>

      {!isCurrentUser && (
        <button
          type="button"
          onClick={() => onToggleFollow(user.id)}
          disabled={isPending}
          className={`mt-1 h-8 min-w-[92px] rounded-full px-4 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed ${
            isFollowing
              ? "border border-[#cfd9de] text-black hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800"
              : "bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-300"
          }`}
        >
          {isPending ? "..." : isFollowing ? "Unfollow" : "Follow"}
        </button>
      )}
    </div>
  );
}

function ProfileConnectionsPage({ tab }: ProfileConnectionsPageProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const currentUserId = useCurrentUserId();

  const { data: myProfileData } = useUserProfilesControllerGetMyProfile();
  const myUserId = myProfileData?.data.profile.user?.id;
  const viewedParamId = id ? Number(id) : undefined;
  const isOwnProfile =
    !id || (Number.isFinite(viewedParamId) && viewedParamId === myUserId);

  const { data: viewedProfileData } = useUserProfilesControllerGetProfile(id ?? "", {
    query: { enabled: Boolean(id) && !isOwnProfile },
  });

  const profile = isOwnProfile
    ? myProfileData?.data.profile
    : viewedProfileData?.data.profile;

  const profileUserId = profile?.user?.id ?? viewedParamId ?? 0;
  const hasProfileUserId = Number.isFinite(profileUserId) && profileUserId > 0;

  const { data: followersData, isLoading: followersLoading } =
    useFollowerControllerGetFollowers(profileUserId, {
      query: { enabled: hasProfileUserId },
    });
  const { data: followingData, isLoading: followingLoading } =
    useFollowerControllerGetFollowing(profileUserId, {
      query: { enabled: hasProfileUserId },
    });

  const activeResponse = tab === "followers" ? followersData?.data : followingData?.data;
  const rawUsers = activeResponse?.users ?? [];
  const users = useMemo(() => toConnectionUsers(rawUsers), [rawUsers]);

  const [hiddenUserIds, setHiddenUserIds] = useState<number[]>([]);
  const visibleUsers = useMemo(
    () => users.filter((user) => !hiddenUserIds.includes(user.id)),
    [users, hiddenUserIds],
  );

  const [followingMap, setFollowingMap] = useState<Record<number, boolean>>({});
  const [pendingMap, setPendingMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const nextMap = Object.fromEntries(
      users.map((user) => [user.id, Boolean(user.isFollowing)]),
    ) as Record<number, boolean>;
    setFollowingMap(nextMap);
  }, [users]);

  useEffect(() => {
    setHiddenUserIds([]);
  }, [tab, profileUserId]);

  const handleBack = () => {
    navigate(isOwnProfile ? "/Profile" : `/Profile/${profileUserId}`);
  };

  const basePath = isOwnProfile ? "/Profile" : `/Profile/${profileUserId}`;

  const handleUserClick = (userId: number) => {
    if (currentUserId && userId === currentUserId) {
      navigate("/Profile");
      return;
    }
    navigate(`/Profile/${userId}`);
  };

  const handleToggleFollow = async (userId: number) => {
    if (pendingMap[userId] || !userId) return;

    const previous = Boolean(followingMap[userId]);
    const optimistic = !previous;

    setPendingMap((prev) => ({ ...prev, [userId]: true }));
    setFollowingMap((prev) => ({ ...prev, [userId]: optimistic }));

    try {
      if (previous) {
        await unfollowUser(userId);
      } else {
        await followUser(userId);
      }

      if (isOwnProfile && tab === "following" && previous) {
        setHiddenUserIds((prev) =>
          prev.includes(userId) ? prev : [...prev, userId],
        );
      }
    } catch {
      setFollowingMap((prev) => ({ ...prev, [userId]: previous }));
    } finally {
      setPendingMap((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const isLoading = tab === "followers" ? followersLoading : followingLoading;
  const profileName = profile?.user?.name || "Profile";
  const profileHandle = profile?.user?.email
    ? `@${profile.user.email.split("@")[0]}`
    : "@user";
  const emptyTitle =
    tab === "followers" ? "Looking for followers?" : "No following yet";
  const emptyDescription =
    tab === "followers"
      ? "When someone follows this account, they will show up here."
      : "This account is not following anyone yet.";

  return (
    <div className="min-h-screen theme-surface flex justify-center transition-colors">
      <div className="w-full max-w-[1265px] flex justify-center xl:justify-start">
        <Sidebar />

        <div className="w-full xl:flex-1 min-w-0 border-x x-divider max-w-[600px]">
          <section className="theme-surface">
            <div className="sticky top-0 z-20 border-b x-divider bg-white/70 backdrop-blur-md dark:bg-neutral-900/70">
              <div className="flex items-center gap-6 px-4 py-1">
                <button
                  type="button"
                  className="h-9 w-9 rounded-full transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  aria-label="Back"
                  onClick={handleBack}
                >
                  <IconArrowLeft size={20} stroke={2} className="mx-auto" />
                </button>
                <div>
                  <h1 className="text-[20px] leading-6 font-bold">{profileName}</h1>
                  <p className="text-[13px] leading-4 text-[#536471] dark:text-neutral-400">
                    {profileHandle}
                  </p>
                </div>
              </div>

              <div className="flex">
                <button
                  type="button"
                  onClick={() => navigate(`${basePath}/followers`)}
                  className="group relative flex-1 py-4 text-[15px] font-medium"
                >
                  <span
                    className={
                      tab === "followers"
                        ? "font-bold text-black dark:text-white"
                        : "text-[#536471] group-hover:text-black dark:text-neutral-400 dark:group-hover:text-white"
                    }
                  >
                    Followers
                  </span>
                  {tab === "followers" && (
                    <span className="absolute inset-x-0 bottom-0 mx-auto h-1 w-[56px] rounded-full bg-[#1d9bf0]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`${basePath}/following`)}
                  className="group relative flex-1 py-4 text-[15px] font-medium"
                >
                  <span
                    className={
                      tab === "following"
                        ? "font-bold text-black dark:text-white"
                        : "text-[#536471] group-hover:text-black dark:text-neutral-400 dark:group-hover:text-white"
                    }
                  >
                    Following
                  </span>
                  {tab === "following" && (
                    <span className="absolute inset-x-0 bottom-0 mx-auto h-1 w-[56px] rounded-full bg-[#1d9bf0]" />
                  )}
                </button>
              </div>
            </div>

            {isLoading && (
              <p className="p-4 text-sm text-neutral-500">Loading {tab}...</p>
            )}

            {!isLoading && visibleUsers.length === 0 && (
              <div className="px-8 py-10">
                <h2 className="text-[42px] leading-[52px] font-extrabold tracking-tight">
                  {emptyTitle}
                </h2>
                <p className="mt-3 max-w-[360px] text-[20px] leading-7 text-[#536471] dark:text-neutral-400">
                  {emptyDescription}
                </p>
              </div>
            )}

            {!isLoading &&
              visibleUsers.map((user) => (
                <ConnectionRow
                  key={user.id}
                  user={user}
                  isCurrentUser={Boolean(currentUserId && user.id === currentUserId)}
                  isFollowing={Boolean(followingMap[user.id])}
                  isPending={Boolean(pendingMap[user.id])}
                  onUserClick={handleUserClick}
                  onToggleFollow={handleToggleFollow}
                />
              ))}
          </section>
        </div>

        <div className="hidden xl:block w-[350px] pl-6 pr-2">
          <div className="sticky top-0 h-screen overflow-y-auto pt-2 pr-1 no-scrollbar">
            <div className="mb-4">
              <Search />
            </div>

            <Trends />
            <Suggestions />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfileConnectionsPage;

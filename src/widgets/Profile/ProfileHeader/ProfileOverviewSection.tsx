import {
  IconArrowLeft,
  IconCalendarEvent,
  IconLocation,
  IconLogout,
} from "@tabler/icons-react";
import { TopBar } from "@/widgets/Feed";

type ProfileOverviewSectionProps = {
  name: string;
  postsCount: number;
  handle: string;
  bio?: string | null;
  location?: string | null;
  joinedDate: string | null;
  bannerUrl?: string;
  avatarUrl?: string;
  isOwnProfile: boolean;
  isFollowing: boolean;
  isFollowLoading: boolean;
  followingCount: number;
  followersCount: number;
  activeTab: number;
  profileTabs: string[];
  onBackClick: () => void;
  onLogoutClick: () => void;
  onOpenAvatar: () => void;
  onOpenEditProfile: () => void;
  onFollowToggle: () => void;
  onOpenFollowing: () => void;
  onOpenFollowers: () => void;
  onChangeTab: (index: number) => void;
};

export function ProfileOverviewSection({
  name,
  postsCount,
  handle,
  bio,
  location,
  joinedDate,
  bannerUrl,
  avatarUrl,
  isOwnProfile,
  isFollowing,
  isFollowLoading,
  followingCount,
  followersCount,
  activeTab,
  profileTabs,
  onBackClick,
  onLogoutClick,
  onOpenAvatar,
  onOpenEditProfile,
  onFollowToggle,
  onOpenFollowing,
  onOpenFollowers,
  onChangeTab,
}: ProfileOverviewSectionProps) {
  return (
    <>
      <div className="sticky top-0 z-10 border-b x-divider bg-white/70 backdrop-blur-md dark:bg-neutral-900/70">
        <div className="flex items-center justify-between px-4 py-1">
          <div className="flex items-center gap-6 h-11">
            <button
              type="button"
              className="h-9 w-9 rounded-full transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Back"
              onClick={onBackClick}
            >
              <IconArrowLeft size={20} stroke={2} className="mx-auto" />
            </button>
            <div>
              <h1 className="text-[20px] leading-6 font-bold">{name}</h1>
              <p className="text-[13px] leading-4 text-[#536471] dark:text-neutral-400">
                {postsCount} posts
              </p>
            </div>
          </div>

          <button
            type="button"
            className="h-9 w-9 rounded-full transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800 text-red-500"
            aria-label="Logout"
            onClick={onLogoutClick}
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
              onClick={onOpenAvatar}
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
              onClick={onOpenEditProfile}
            >
              Edit profile
            </button>
          ) : (
            <button
              type="button"
              onClick={onFollowToggle}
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

        {bio && <div className="mt-3 text-gray-900 dark:text-white">{bio}</div>}

        {(location || joinedDate) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600 dark:text-neutral-400">
            {location && (
              <div className="flex items-center gap-1">
                <IconLocation size={18} stroke={2} />
                <span className="text-md leading-6">{location}</span>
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
            onClick={onOpenFollowing}
            className="hover:underline hover:underline-offset-2 hover:decoration-1"
          >
            <span className="font-semibold text-black dark:text-white">
              {followingCount}
            </span>{" "}
            <span className="text-[#536471] dark:text-neutral-400">Following</span>
          </button>
          <button
            type="button"
            onClick={onOpenFollowers}
            className="hover:underline hover:underline-offset-2 hover:decoration-1"
          >
            <span className="font-semibold text-black dark:text-white">
              {followersCount}
            </span>{" "}
            <span className="text-[#536471] dark:text-neutral-400">Followers</span>
          </button>
        </div>
      </div>

      <div>
        <TopBar
          tabs={profileTabs}
          stretchTabs={false}
          scrollOnOverflow
          hideOnScroll={false}
          activeTabIndex={activeTab}
          onTabChange={onChangeTab}
        />
      </div>
    </>
  );
}

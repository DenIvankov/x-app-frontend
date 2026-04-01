import { ProfileOverviewSection } from "./ProfileOverviewSection";
import { useDisclosure } from "@mantine/hooks";
import { useEffect, useMemo, useState } from "react";
import { EditProfileModal, type ProfileFormData } from "../EditProfileModal";
import { AvatarModal } from "../AvatarModal";
import {
  useFollowerControllerGetFollowers,
  useFollowerControllerGetFollowing,
  usePostsControllerDeletePost,
  useUserProfilesControllerGetMyProfile,
  useUserProfilesControllerGetProfile,
  useUserProfilesControllerCreateProfile,
  getCommentsControllerFindCommentsByPostIdQueryKey,
  getPostsControllerFindAllPostsQueryKey,
  getPostsControllerFindPostsByAuthorIdQueryKey,
  getPostsControllerFindPostByIdQueryKey,
  usePostsControllerFindPostsByAuthorId,
  getUserProfilesControllerGetMyProfileQueryKey,
} from "@/shared/api/generated/karateAPI";
import { decodeJwt } from "@/shared/lib/decodeJwt";
import { authService } from "@/app/api/authService";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import { authStore } from "@/app/store/authStore";
import { followUser, getIsFollowing, unfollowUser } from "@/shared/api/followApi";
import { PostReplyModal } from "@/widgets/Feed/ReplyModal";
import type { Post as ApiPost } from "@/shared/api/model/post";
import {
  getCommentedPostsByUser,
  getLikedPostsByUser,
  getProfileLikedPostsQueryKey,
  getProfileRepliedPostsQueryKey,
} from "@/shared/api/profileFeedApi";
import { useCurrentUserId } from "@/shared/hooks/useCurrentUserId";
import { useSnackbar } from "@/shared/hooks/useSnackbar";
import { ProfilePostsSection } from "./ProfilePostsSection";
import { useFeedInteractions } from "@/shared/hooks/useFeedInteractions";
import { useFeedLikeAndReply } from "@/shared/hooks/useFeedLikeAndReply";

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
  const [activeTab, setActiveTab] = useState(0);
  const viewerUserId = useCurrentUserId();
  const { showMessage, showError, snackbarNode } = useSnackbar();
  const {
    favoritingPostIds,
    repostingPostIds,
    handleFavoriteToggle,
    handleRepost,
    sharePost,
  } = useFeedInteractions({
    queryClient,
    showMessage,
    showError,
    onRepostSuccess: async () => {
      await invalidateProfileFeeds();
    },
  });
  const deletePostMutation = usePostsControllerDeletePost();
  const [deletingPostIds, setDeletingPostIds] = useState<
    Record<number, boolean>
  >({});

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

  const authorPosts = useMemo(() => {
    const payload = authorPostsData?.data as
      | ApiPost[]
      | { posts?: ApiPost[]; data?: ApiPost[] }
      | undefined;
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.posts)) return payload.posts;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
  }, [authorPostsData?.data]);

  const authoredOriginalPosts = useMemo(
    () =>
      authorPosts.filter((post) => {
        const candidate = post as ApiPost & { originalPost?: ApiPost | null };
        return !candidate.originalPost;
      }),
    [authorPosts],
  );

  const repostedPosts = useMemo(
    () =>
      authorPosts.filter((post) => {
        const candidate = post as ApiPost & { originalPost?: ApiPost | null };
        return Boolean(candidate.originalPost);
      }),
    [authorPosts],
  );

  const { data: repliedPosts = [], isLoading: isRepliesLoading } = useQuery({
    queryKey: hasProfileUserId
      ? getProfileRepliedPostsQueryKey(profileUserId)
      : ["profile-feed", "replies", "disabled"],
    queryFn: () => getCommentedPostsByUser(profileUserId),
    enabled: hasProfileUserId,
    staleTime: 15000,
  });

  const { data: likedPosts = [], isLoading: isLikesLoading } = useQuery({
    queryKey: hasProfileUserId
      ? getProfileLikedPostsQueryKey(profileUserId)
      : ["profile-feed", "liked", "disabled"],
    queryFn: () => getLikedPostsByUser(profileUserId),
    enabled: hasProfileUserId,
    staleTime: 15000,
  });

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

  const invalidateProfileFeeds = async () => {
    await queryClient.invalidateQueries({
      queryKey: getPostsControllerFindAllPostsQueryKey(),
    });
    if (hasProfileUserId) {
      await queryClient.invalidateQueries({
        queryKey: getProfileRepliedPostsQueryKey(profileUserId),
      });
      await queryClient.invalidateQueries({
        queryKey: getProfileLikedPostsQueryKey(profileUserId),
      });
    }
    if (Number.isFinite(profileUserId) && profileUserId > 0) {
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindPostsByAuthorIdQueryKey(profileUserId),
      });
    }
  };

  const {
    likingPostIds,
    handleLikeToggle,
    replyingPost,
    replyError,
    openReplyModal,
    closeReplyModal,
    handleReplySubmit,
    isReplySubmitting,
  } = useFeedLikeAndReply({
    queryClient,
    currentUserId: viewerUserId,
    showError,
    getPostByIdQueryKey: getPostsControllerFindPostByIdQueryKey,
    getCommentsByPostIdQueryKey: getCommentsControllerFindCommentsByPostIdQueryKey,
    onLikeSuccess: async (post) => {
      await invalidateProfileFeeds();
      await queryClient.invalidateQueries({
        queryKey: getPostsControllerFindPostByIdQueryKey(post.id),
      });
    },
    onReplySuccess: async () => {
      await invalidateProfileFeeds();
    },
  });

  const setDeletePending = (postId: number, pending: boolean) => {
    setDeletingPostIds((prev) => {
      if (pending) return { ...prev, [postId]: true };
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  };

  const handleDeletePost = (post: ApiPost) => {
    const confirmed = window.confirm("Delete this post?");
    if (!confirmed) return;

    setDeletePending(post.id, true);
    deletePostMutation.mutate(
      { id: post.id },
      {
        onSuccess: async () => {
          await invalidateProfileFeeds();
          showMessage("Post deleted");
        },
        onError: () => {
          showError("Failed to delete post. Please try again.");
        },
        onSettled: () => {
          setDeletePending(post.id, false);
        },
      },
    );
  };

  const profileTabs = ["Posts", "Replies", "Reposts", "Likes"];

  const activePosts = useMemo(() => {
    if (activeTab === 1) return repliedPosts;
    if (activeTab === 2) return repostedPosts;
    if (activeTab === 3) return likedPosts;
    return authoredOriginalPosts;
  }, [activeTab, authoredOriginalPosts, likedPosts, repliedPosts, repostedPosts]);

  const activeLoading = useMemo(() => {
    if (activeTab === 1) return isRepliesLoading;
    if (activeTab === 3) return isLikesLoading;
    return false;
  }, [activeTab, isLikesLoading, isRepliesLoading]);

  return (
    <section className="theme-surface">
      <ProfileOverviewSection
        name={name}
        postsCount={resolvedPostsCount}
        handle={handle}
        bio={profile?.bio}
        location={profile?.location}
        joinedDate={joinedDate}
        bannerUrl={bannerUrl}
        avatarUrl={avatarUrl}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
        isFollowLoading={isFollowLoading}
        followingCount={resolvedFollowingCount}
        followersCount={resolvedFollowersCount}
        activeTab={activeTab}
        profileTabs={profileTabs}
        onBackClick={handleBackClick}
        onLogoutClick={handleLogoutClick}
        onOpenAvatar={openAvatar}
        onOpenEditProfile={open}
        onFollowToggle={handleFollowToggle}
        onOpenFollowing={handleOpenFollowing}
        onOpenFollowers={handleOpenFollowers}
        onChangeTab={setActiveTab}
      />

      <ProfilePostsSection
        activeLoading={activeLoading}
        activePosts={activePosts}
        viewerUserId={viewerUserId}
        likingPostIds={likingPostIds}
        favoritingPostIds={favoritingPostIds}
        repostingPostIds={repostingPostIds}
        deletingPostIds={deletingPostIds}
        onLikeToggle={handleLikeToggle}
        onFavoriteToggle={handleFavoriteToggle}
        onRepost={handleRepost}
        onReplyOpen={openReplyModal}
        onShare={sharePost}
        onDelete={handleDeletePost}
        onOpenPost={(postId) => navigate(`/post/${postId}`)}
        onOpenProfile={(userId) => {
          if (viewerUserId && userId === viewerUserId) {
            navigate("/Profile");
            return;
          }
          navigate(`/Profile/${userId}`);
        }}
      />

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
      <PostReplyModal
        post={replyingPost}
        currentUserId={viewerUserId}
        error={replyError}
        isSubmitting={isReplySubmitting}
        onClose={closeReplyModal}
        onSubmit={handleReplySubmit}
        onOpenProfile={(userId) => {
          if (viewerUserId && userId === viewerUserId) {
            navigate("/Profile");
            return;
          }
          navigate(`/Profile/${userId}`);
        }}
      />
      {snackbarNode}
    </section>
  );
}

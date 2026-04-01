import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import {
  getPostsControllerFindAllPostsQueryKey,
  usePostsControllerCreatePost,
  useUserProfilesControllerGetMyProfile,
} from "@/shared/api/generated/karateAPI";
import { FOLLOWING_FEED_QUERY_KEY } from "@/shared/api/followingFeedApi";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";
import {
  IconMoodSmile,
  IconPolaroid,
  IconUser,
  IconX,
} from "@tabler/icons-react";

type PostBoxProps = {
  mode?: "inline" | "modal";
  open?: boolean;
  onClose?: () => void;
};

const MAX_MEDIA_FILES = 4;
const ACCEPTED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];
const ACCEPTED_MEDIA_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".jfif",
  ".png",
  ".webp",
  ".mp4",
  ".webm",
  ".mov",
];
const QUICK_EMOJIS = [
  "😀",
  "😂",
  "😍",
  "🥹",
  "🔥",
  "👏",
  "👍",
  "🙏",
  "🎉",
  "🤝",
  "💯",
  "🚀",
];

const HASHTAG_REGEX = /#([\p{L}\p{N}_]+)/gu;

function extractHashtags(text: string) {
  const matches = text.matchAll(HASHTAG_REGEX);
  const unique = new Set<string>();

  for (const match of matches) {
    const normalized = String(match[1] ?? "").trim().toLowerCase();
    if (normalized.length > 0) {
      unique.add(normalized);
    }
  }

  return [...unique];
}

function createPostFormData(text: string, files: File[]) {
  const trimmed = text.trim();
  const safeContent = trimmed.length > 0 ? trimmed : " ";
  const title =
    trimmed.length > 0
      ? trimmed.length > 60
        ? `${trimmed.slice(0, 57)}...`
        : trimmed
      : "Media post";

  return {
    title,
    content: safeContent,
    media: files,
  };
}

function hasAcceptedMediaExtension(fileName: string) {
  const normalized = fileName.toLowerCase();
  return ACCEPTED_MEDIA_EXTENSIONS.some((ext) => normalized.endsWith(ext));
}

export function PostBox({ mode = "inline", open = true, onClose }: PostBoxProps) {
  const [text, setText] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isModal = mode === "modal";

  const createPostMutation = usePostsControllerCreatePost();
  const trimmedText = text.trim();
  const hasMedia = mediaFiles.length > 0;
  const isDisabled =
    (trimmedText.length === 0 && !hasMedia) || createPostMutation.isPending;
  const detectedHashtags = useMemo(() => extractHashtags(text), [text]);

  const { data: profileData } = useUserProfilesControllerGetMyProfile();
  const profile = profileData?.data.profile;
  const avatarUrl = resolveApiAssetUrl(profile?.avatar);
  const mediaPreviews = useMemo(
    () =>
      mediaFiles.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    [mediaFiles],
  );

  useEffect(() => {
    return () => {
      mediaPreviews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [mediaPreviews]);

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!emojiPickerRef.current || emojiPickerRef.current.contains(target))
        return;
      setIsEmojiOpen(false);
    };

    document.addEventListener("mousedown", onDocumentClick);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
    };
  }, []);

  useEffect(() => {
    if (!isModal || !open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModal, onClose, open]);

  const resetComposer = () => {
    setText("");
    setMediaFiles([]);
    setMediaError(null);
    setIsEmojiOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAvatarClick = () => {
    navigate("/Profile");
  };

  const handleCreatePost = () => {
    if (trimmedText.length === 0 && !hasMedia) return;
    setMediaError(null);

    createPostMutation.mutate(
      {
        data: createPostFormData(text, mediaFiles) as any,
      },
      {
        onSuccess: () => {
          resetComposer();
          if (isModal) {
            onClose?.();
          }
          queryClient.invalidateQueries({
            queryKey: getPostsControllerFindAllPostsQueryKey(),
          });
          queryClient.invalidateQueries({
            queryKey: FOLLOWING_FEED_QUERY_KEY,
          });
        },
        onError: (error: any) => {
          const message =
            typeof error?.response?.data?.message === "string"
              ? error.response.data.message
              : Array.isArray(error?.response?.data?.message)
                ? error.response.data.message.join(", ")
                : "Failed to create post. Please try again.";
          setMediaError(message);
        },
      },
    );
  };

  const handleOpenMediaPicker = () => {
    fileInputRef.current?.click();
  };

  const handleMediaChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    const invalid = selected.find((file) => {
      if (ACCEPTED_MEDIA_TYPES.includes(file.type)) {
        return false;
      }
      // Some browsers provide an empty MIME type for valid files (for example .jfif).
      return !hasAcceptedMediaExtension(file.name);
    });
    if (invalid) {
      setMediaError(
        "Unsupported file type. Use jpg/jpeg/jfif/png/webp/mp4/webm/mov.",
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setMediaError(null);
    setMediaFiles((prev) => {
      const combined = [...prev, ...selected];
      if (combined.length > MAX_MEDIA_FILES) {
        setMediaError(`You can attach up to ${MAX_MEDIA_FILES} files.`);
      }
      return combined.slice(0, MAX_MEDIA_FILES);
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveMedia = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
    setMediaError(null);
  };

  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setText((prev) => `${prev}${emoji}`);
      setIsEmojiOpen(false);
      return;
    }

    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    setText(next);
    setIsEmojiOpen(false);

    requestAnimationFrame(() => {
      textarea.focus();
      const nextCaretPosition = start + emoji.length;
      textarea.setSelectionRange(nextCaretPosition, nextCaretPosition);
    });
  };

  const composer = (
    <div
      className={`flex gap-3 p-4 ${isModal ? "" : "border-b x-divider"}`}
    >
      <button
        type="button"
        onClick={handleAvatarClick}
        className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-gray-200 dark:bg-neutral-700 hover:opacity-90 transition-opacity"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Avatar"
            className="w-full h-full object-cover"
          />
        ) : (
          <IconUser size={24} stroke={1} className="text-gray-500" />
        )}
      </button>
      <div className="flex-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.jpg,.jpeg,.jfif,.png,.webp,.mp4,.webm,.mov"
          multiple
          className="hidden"
          onChange={handleMediaChange}
        />

        <textarea
          ref={textareaRef}
          className="w-full min-h-10 bg-transparent outline-none resize-none text-lg leading-6 pt-2 placeholder:text-xl"
          placeholder="What's happening?"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        {detectedHashtags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {detectedHashtags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-900/35 dark:text-sky-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {mediaFiles.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
            {mediaPreviews.map(({ file, previewUrl }, index) => {
              const isVideo = file.type.startsWith("video/");

              return (
                <div
                  key={`${file.name}-${file.lastModified}-${index}`}
                  className="relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800"
                >
                  {isVideo ? (
                    <video
                      src={previewUrl}
                      className="h-44 w-full object-cover"
                      controls
                      playsInline
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveMedia(index)}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                    aria-label="Remove media"
                  >
                    <IconX size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {mediaError && (
          <p className="mt-2 text-sm text-red-500">{mediaError}</p>
        )}

        <div className="flex justify-between items-center mt-2">
          <div className="relative" ref={emojiPickerRef}>
            <button
              type="button"
              className="x-button-tool"
              onClick={handleOpenMediaPicker}
            >
              <IconPolaroid color="#1DA1F2" stroke={2} size={20} />
            </button>
            <button
              type="button"
              className="x-button-tool"
              onClick={() => setIsEmojiOpen((prev) => !prev)}
            >
              <IconMoodSmile color="#1DA1F2" stroke={2} size={20} />
            </button>

            {isEmojiOpen && (
              <div className="absolute left-0 top-11 z-20 w-64 rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                <div className="grid grid-cols-6 gap-1">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="h-9 w-9 rounded-lg text-xl hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      onClick={() => handleEmojiSelect(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={isDisabled}
            className="x-button-primary"
            onClick={handleCreatePost}
          >
            {createPostMutation.isPending ? "Posting..." : "Post"}
          </button>
        </div>
      </div>
    </div>
  );

  if (!isModal) {
    return composer;
  }

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/45 px-3 py-4 sm:items-center"
      onClick={() => {
        resetComposer();
        onClose?.();
      }}
    >
      <div
        className="w-full max-w-[620px] overflow-hidden rounded-2xl border x-divider bg-white shadow-2xl dark:bg-neutral-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b x-divider px-4 py-2.5">
          <p className="text-sm font-semibold">Create post</p>
          <button
            type="button"
            onClick={() => {
              resetComposer();
              onClose?.();
            }}
            className="rounded-full p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close post modal"
          >
            <IconX size={18} />
          </button>
        </div>
        <div className="max-h-[85vh] overflow-y-auto">{composer}</div>
      </div>
    </div>
  );
}

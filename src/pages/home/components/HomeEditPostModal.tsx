import { IconPolaroid, IconX } from "@tabler/icons-react";
import type { ChangeEvent, RefObject } from "react";
import type { PostMediaItem } from "@/widgets/Feed/Post/Post";

type MediaPreview = {
  file: File;
  previewUrl: string;
};

type HomeEditPostModalProps = {
  open: boolean;
  editText: string;
  onEditTextChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  isSaving: boolean;
  editFileInputRef: RefObject<HTMLInputElement | null>;
  onEditMediaChange: (event: ChangeEvent<HTMLInputElement>) => void;
  existingMedia: PostMediaItem[];
  removedMediaIds: number[];
  newMediaPreviews: MediaPreview[];
  onToggleRemoveExistingMedia: (mediaId: number) => void;
  onRemoveNewMedia: (index: number) => void;
  editMediaError: string | null;
};

export function HomeEditPostModal({
  open,
  editText,
  onEditTextChange,
  onClose,
  onSave,
  isSaving,
  editFileInputRef,
  onEditMediaChange,
  existingMedia,
  removedMediaIds,
  newMediaPreviews,
  onToggleRemoveExistingMedia,
  onRemoveNewMedia,
  editMediaError,
}: HomeEditPostModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl dark:bg-neutral-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold">Edit post</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close edit modal"
          >
            <IconX size={18} />
          </button>
        </div>

        <textarea
          className="w-full min-h-24 rounded-xl border border-neutral-200 bg-transparent p-3 outline-none focus:border-sky-500 dark:border-neutral-700"
          value={editText}
          onChange={(event) => onEditTextChange(event.target.value)}
          placeholder="What's happening?"
        />

        <input
          ref={editFileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.jpg,.jpeg,.jfif,.png,.webp,.mp4,.webm,.mov"
          multiple
          className="hidden"
          onChange={onEditMediaChange}
        />

        {(existingMedia.length > 0 || newMediaPreviews.length > 0) && (
          <div className="mt-3 space-y-2">
            {existingMedia.length > 0 && (
              <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
                {existingMedia.map((item) => {
                  const isMarkedForRemoval = removedMediaIds.includes(item.id);

                  return (
                    <div
                      key={`existing-${item.id}`}
                      className={`relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 ${
                        isMarkedForRemoval ? "opacity-45" : ""
                      }`}
                    >
                      {item.type === "video" ? (
                        <video
                          src={item.url}
                          controls
                          playsInline
                          className="h-40 w-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt="Existing post media"
                          className="h-40 w-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        className="absolute right-2 top-2 rounded-full bg-black/75 px-2 py-1 text-xs font-semibold text-white hover:bg-black"
                        onClick={() => onToggleRemoveExistingMedia(item.id)}
                        aria-label="Toggle existing media removal"
                      >
                        {isMarkedForRemoval ? "Undo" : "Remove"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {newMediaPreviews.length > 0 && (
              <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
                {newMediaPreviews.map(({ file, previewUrl }, index) => (
                  <div
                    key={`new-${file.name}-${file.lastModified}-${index}`}
                    className="relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800"
                  >
                    {file.type.startsWith("video/") ? (
                      <video
                        src={previewUrl}
                        controls
                        playsInline
                        className="h-40 w-full object-cover"
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt={file.name}
                        className="h-40 w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                      onClick={() => onRemoveNewMedia(index)}
                      aria-label="Remove new media"
                    >
                      <IconX size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {removedMediaIds.length > 0 && (
          <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
            Marked for removal: {removedMediaIds.length}
          </p>
        )}

        {editMediaError && (
          <p className="mt-2 text-sm text-red-500">{editMediaError}</p>
        )}

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => editFileInputRef.current?.click()}
            className="x-button-tool rounded-full border border-neutral-200 dark:border-neutral-700"
          >
            <IconPolaroid color="#1DA1F2" stroke={2} size={20} />
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-full border border-neutral-300 px-4 text-sm font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="x-button-primary"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

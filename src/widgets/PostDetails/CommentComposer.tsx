import { IconMoodSmile, IconUser } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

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

interface CommentComposerProps {
  avatarUrl?: string;
  disabled?: boolean;
  onSubmit: (value: string) => void;
}

export function CommentComposer({
  avatarUrl,
  disabled = false,
  onSubmit,
}: CommentComposerProps) {
  const [value, setValue] = useState("");
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const trimmed = value.trim();
  const isSubmitDisabled = disabled || trimmed.length === 0;

  const handleSubmit = () => {
    if (isSubmitDisabled) return;
    onSubmit(trimmed);
    setValue("");
  };

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!emojiPickerRef.current || emojiPickerRef.current.contains(target)) return;
      setIsEmojiOpen(false);
    };

    document.addEventListener("mousedown", onDocumentClick);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
    };
  }, []);

  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setValue((prev) => `${prev}${emoji}`);
      setIsEmojiOpen(false);
      return;
    }

    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`;
    setValue(next);
    setIsEmojiOpen(false);

    requestAnimationFrame(() => {
      textarea.focus();
      const nextCaretPosition = start + emoji.length;
      textarea.setSelectionRange(nextCaretPosition, nextCaretPosition);
    });
  };

  return (
    <div className="border-b x-divider p-4">
      <div className="flex gap-3">
        <div className="avatar overflow-hidden rounded-full flex items-center justify-center">
          {avatarUrl ? (
            <img src={avatarUrl} alt="My avatar" className="h-full w-full object-cover" />
          ) : (
            <IconUser size={24} stroke={1.2} className="text-neutral-500" />
          )}
        </div>
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            className="w-full resize-none bg-transparent text-[17px] leading-6 outline-none placeholder:text-neutral-500"
            placeholder="Post your reply"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <div className="mt-2 flex items-center justify-between">
            <div className="relative" ref={emojiPickerRef}>
              <button
                type="button"
                className="x-button-tool"
                onClick={() => setIsEmojiOpen((prev) => !prev)}
                aria-label="Add emoji"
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
              className="x-button-primary"
              disabled={isSubmitDisabled}
              onClick={handleSubmit}
            >
              {disabled ? "Replying..." : "Reply"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

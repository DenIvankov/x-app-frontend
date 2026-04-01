import { IconMoodSmile } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

interface ReplyInputProps {
  onSubmit: (value: string) => void;
  disabled?: boolean;
  submitLabel?: string;
}

const QUICK_EMOJIS = [
  "\u{1F602}",
  "\u{1F923}",
  "\u{1F60D}",
  "\u{1F979}",
  "\u{1F525}",
  "\u{1F44F}",
  "\u{1F44D}",
  "\u{1F64F}",
  "\u{1F389}",
  "\u{1F91D}",
  "\u{1F4AF}",
  "\u{1F680}",
];

export function ReplyInput({
  onSubmit,
  disabled = false,
  submitLabel = "Reply",
}: ReplyInputProps) {
  const [value, setValue] = useState("");
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const canReply = value.trim().length > 0 && !disabled;

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!emojiPickerRef.current || emojiPickerRef.current.contains(target)) {
        return;
      }
      setIsEmojiOpen(false);
    };

    document.addEventListener("mousedown", onDocumentClick);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
    };
  }, []);

  const handleReply = () => {
    if (!canReply) return;
    onSubmit(value.trim());
    setValue("");
  };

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
    <div className="px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
      <div className="rounded-2xl border border-transparent transition-colors focus-within:border-sky-400/70">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              handleReply();
            }
          }}
          placeholder="Место для вашего комментария"
          disabled={disabled}
          className="min-h-24 w-full resize-none border-none bg-transparent px-1 py-2 text-[18px] leading-7 text-black outline-none placeholder:text-xl placeholder:font-normal placeholder:leading-8 placeholder:text-neutral-500 dark:text-white dark:placeholder:text-neutral-500 sm:min-h-28 sm:text-[20px]"
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div
          className="relative flex items-center gap-1 text-sky-500"
          ref={emojiPickerRef}
        >
          <button
            type="button"
            aria-label="Add emoji"
            onClick={() => setIsEmojiOpen((prev) => !prev)}
            className="rounded-full p-2 hover:bg-sky-50 dark:hover:bg-sky-900/20"
          >
            <IconMoodSmile size={20} />
          </button>
          {isEmojiOpen && (
            <div className="absolute bottom-11 left-0 z-20 w-64 rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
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
          onClick={handleReply}
          disabled={!canReply}
          className="h-10 rounded-full bg-black px-5 text-[17px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:bg-neutral-400 dark:bg-white dark:text-black dark:disabled:bg-neutral-700 dark:disabled:text-neutral-300"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

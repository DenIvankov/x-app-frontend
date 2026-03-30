import { IconArrowLeft } from "@tabler/icons-react";

interface PostThreadHeaderProps {
  onBack: () => void;
}

export function PostThreadHeader({ onBack }: PostThreadHeaderProps) {
  return (
    <div className="sticky top-0 z-20 border-b x-divider bg-white/80 px-3 py-2 backdrop-blur-md dark:bg-neutral-900/80">
      <div className="flex items-center gap-4">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
          aria-label="Back"
          onClick={onBack}
        >
          <IconArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold leading-6">Post</h1>
        </div>
      </div>
    </div>
  );
}

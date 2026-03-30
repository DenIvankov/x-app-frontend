interface TabProps {
  label: string;
  isActive: boolean;
  stretch?: boolean;
  isEdge?: boolean;
  mobileScroll?: boolean;
  onClick: () => void;
}

export function Tab({
  label,
  isActive,
  stretch = false,
  isEdge = false,
  mobileScroll = false,
  onClick,
}: TabProps) {
  const shouldStretch = stretch && !isEdge;
  const isEdgeInStretchMode = stretch && isEdge;
  const shouldStretchDesktopOnly = shouldStretch && mobileScroll;

  return (
    <div
      className={`relative flex ${
        shouldStretchDesktopOnly
          ? "flex-none sm:flex-1"
          : shouldStretch
            ? "flex-1"
            : "flex-none"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`
          relative flex h-[53px] items-center justify-center whitespace-nowrap
          transition-colors
          hover:bg-neutral-100 dark:hover:bg-neutral-800
          ${
            shouldStretchDesktopOnly
              ? "w-auto px-4 sm:w-full sm:px-0"
              : shouldStretch
                ? "w-full"
                : isEdgeInStretchMode
                  ? "px-4"
                  : "w-[100px]"
          }
        `}
      >
        <span className="relative inline-flex items-center">
          <span
            className={
              isActive
                ? "text-[15px] font-bold text-black dark:text-white"
                : "text-[15px] font-medium text-[#536471] dark:text-neutral-400"
            }
          >
            {label}
          </span>

          {isActive && (
            <span
              className="
                absolute bottom-0 left-0 right-0
                h-[4px]
                bg-sky-500
                rounded-full
              "
            />
          )}
        </span>
      </button>
    </div>
  );
}

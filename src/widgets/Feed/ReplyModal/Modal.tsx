import { IconX } from "@tabler/icons-react";
import { useEffect, type ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ isOpen, onClose, children }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    // Close by ESC to match native modal behavior.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-0 sm:p-4 x-modal-overlay"
      onMouseDown={(event) => {
        // Close only when user clicks outside the modal panel.
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Reply modal"
    >
      <div className="x-modal-panel relative flex max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-none bg-white shadow-2xl dark:bg-black sm:rounded-2xl">
        <div className="flex items-center justify-between px-4 pb-1 pt-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reply modal"
            className="rounded-full p-2 text-black transition-colors hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-900"
          >
            <IconX size={20} />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

import { IconX } from "@tabler/icons-react";

interface AvatarModalProps {
  opened: boolean;
  onClose: () => void;
  avatarUrl?: string;
  name: string;
}

export function AvatarModal({
  opened,
  onClose,
  avatarUrl,
  name,
}: AvatarModalProps) {
  if (!opened || !avatarUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      {/* Кнопка закрытия */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 left-4 p-2 rounded-full hover:bg-white/10 transition"
      >
        <IconX size={28} className="text-white" stroke={2} />
      </button>

      {/* Фото */}
      <img
        src={avatarUrl}
        alt={name}
        className="max-h-[90vh] max-w-[90vw] w-auto h-auto object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

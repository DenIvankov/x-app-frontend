import { useRef, useState, useEffect } from "react";
import { IconCamera, IconX } from "@tabler/icons-react";

interface ImageUploadProps {
  type: "avatar" | "banner";
  currentImageUrl?: string;
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
}

export function ImageUpload({
  type,
  currentImageUrl,
  onImageSelect,
  onImageRemove,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | undefined>(currentImageUrl);
  const [isHovered, setIsHovered] = useState(false);

  // Обновляем preview при изменении currentImageUrl
  useEffect(() => {
    setPreview(currentImageUrl);
  }, [currentImageUrl]);

  // Сбрасываем selected файл при удалении
  useEffect(() => {
    if (!currentImageUrl) {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }, [currentImageUrl]);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      onImageSelect(file);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Вы уверены, что хотите удалить это изображение?")) {
      setPreview(undefined);
      onImageRemove();
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const isAvatar = type === "avatar";

  // Баннер
  if (!isAvatar) {
    return (
      <>
        <div
          className="relative h-48 w-full bg-gray-200 dark:bg-neutral-700 cursor-pointer"
          onClick={handleClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {preview ? (
            <>
              <img
                src={preview}
                alt="banner"
                className={`w-full h-full object-cover ${
                  isHovered ? "brightness-50" : ""
                } transition-all rounded-t-lg`}
              />
              {isHovered && (
                <div className="absolute inset-0 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    className="p-3 rounded-full bg-white/90 dark:bg-neutral-800/90 hover:bg-white dark:hover:bg-neutral-700 transition shadow-lg"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClick();
                    }}
                    title="Change photo"
                  >
                    <IconCamera
                      size={20}
                      className="text-gray-700 dark:text-gray-300"
                    />
                  </button>
                  <button
                    type="button"
                    className="p-3 rounded-full bg-white/90 dark:bg-neutral-800/90 hover:bg-red-100 dark:hover:bg-red-900 transition shadow-lg"
                    onClick={handleRemove}
                    title="Remove photo"
                  >
                    <IconX
                      size={20}
                      className="text-gray-700 dark:text-gray-300"
                    />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <IconCamera
                size={32}
                className="text-gray-400 dark:text-neutral-500"
              />
            </div>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </>
    );
  }

  // Аватар
  return (
    <>
      <div className="relative -mt-16 ml-4 mb-4">
        <div
          className="relative h-32 w-32 rounded-full bg-gray-200 dark:bg-neutral-700 cursor-pointer overflow-hidden border-4 border-white dark:border-neutral-900"
          onClick={handleClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {preview ? (
            <>
              <img
                src={preview}
                alt="avatar"
                className={`w-full h-full object-cover ${
                  isHovered ? "brightness-50" : ""
                } transition-all`}
              />
              {isHovered && (
                <div className="absolute inset-0 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    className="p-2 rounded-full bg-white/90 dark:bg-neutral-800/90 hover:bg-white dark:hover:bg-neutral-700 transition shadow-lg"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClick();
                    }}
                    title="Change photo"
                  >
                    <IconCamera
                      size={18}
                      className="text-gray-700 dark:text-gray-300"
                    />
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded-full bg-white/90 dark:bg-neutral-800/90 hover:bg-red-100 dark:hover:bg-red-900 transition shadow-lg"
                    onClick={handleRemove}
                    title="Remove photo"
                  >
                    <IconX
                      size={18}
                      className="text-gray-700 dark:text-gray-300"
                    />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <IconCamera
                size={32}
                className="text-gray-400 dark:text-neutral-500"
              />
            </div>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </>
  );
}

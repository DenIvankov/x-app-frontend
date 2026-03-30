import { useForm } from "react-hook-form";
import { Modal, Button, TextInput, Textarea, Stack } from "@mantine/core";
import { useEffect, useState } from "react";
import { ImageUpload } from "./ImageUpload";

export interface ProfileFormData {
  firstName: string;
  lastName: string;
  bio: string;
  location: string;
  website: string;
  birthDate: string;
  avatar?: File | null;
  banner?: File | null;
}

interface EditProfileModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (data: ProfileFormData) => void;
  defaultValues?: Partial<ProfileFormData>;
  isLoading?: boolean;
  avatarUrl?: string;
  bannerUrl?: string;
}

export function EditProfileModal({
  opened,
  onClose,
  onSubmit,
  defaultValues,
  isLoading = false,
  avatarUrl,
  bannerUrl,
}: EditProfileModalProps) {
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null);
  const [selectedBanner, setSelectedBanner] = useState<File | null>(null);

  // Полные URL для изображений (приходят уже полными из ProfileHeader)
  const fullAvatarUrl = avatarUrl;
  const fullBannerUrl = bannerUrl;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileFormData>({
    defaultValues: {
      firstName: "",
      lastName: "",
      bio: "",
      location: "",
      website: "",
      birthDate: "",
    },
  });

  // Обновляем форму при изменении defaultValues
  useEffect(() => {
    if (defaultValues) {
      // Форматируем дату из ISO в YYYY-MM-DD для input type="date"
      let formattedBirthDate = "";
      if (defaultValues.birthDate) {
        try {
          const date = new Date(defaultValues.birthDate);
          if (!isNaN(date.getTime())) {
            formattedBirthDate = date.toISOString().split("T")[0];
          }
        } catch {
          formattedBirthDate = defaultValues.birthDate;
        }
      }

      reset({
        firstName: defaultValues.firstName || "",
        lastName: defaultValues.lastName || "",
        bio: defaultValues.bio || "",
        location: defaultValues.location || "",
        website: defaultValues.website || "",
        birthDate: formattedBirthDate,
      });
    }
  }, [defaultValues, reset]);

  const handleFormSubmit = (data: ProfileFormData) => {
    onSubmit({
      ...data,
      avatar: selectedAvatar,
      banner: selectedBanner,
    });
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Edit profile"
      centered
      size="lg"
      radius={"lg"}
      classNames={{
        title: "font-bold text-lg",
      }}
      styles={{
        content: {
          borderRadius: "16px",
          overflow: "hidden", // 👈 как в X
        },
        body: {
          maxHeight: "70vh",
          overflowY: "auto", // 👈 скролл переносим сюда
        },
      }}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)}>
        {/* Banner и Avatar размещаем вне Stack для правильного позиционирования */}
        <div className="relative">
          {/* Banner upload */}
          <ImageUpload
            key={fullBannerUrl || "no-banner"}
            type="banner"
            currentImageUrl={fullBannerUrl}
            onImageSelect={setSelectedBanner}
            onImageRemove={() => setSelectedBanner(null)}
          />

          {/* Avatar upload */}
          <ImageUpload
            key={fullAvatarUrl || "no-avatar"}
            type="avatar"
            currentImageUrl={fullAvatarUrl}
            onImageSelect={setSelectedAvatar}
            onImageRemove={() => setSelectedAvatar(null)}
          />
        </div>

        <Stack gap="md" className="mt-2">
          <TextInput
            label="First Name"
            placeholder="Enter your first name"
            {...register("firstName")}
            error={errors.firstName?.message}
          />

          <TextInput
            label="Last Name"
            placeholder="Enter your last name"
            {...register("lastName")}
            error={errors.lastName?.message}
          />

          <Textarea
            label="Bio"
            placeholder="Tell us about yourself"
            autosize
            minRows={3}
            maxRows={6}
            {...register("bio")}
            error={errors.bio?.message}
          />

          <TextInput
            label="Location"
            placeholder="Where are you located?"
            {...register("location")}
            error={errors.location?.message}
          />

          <TextInput
            label="Website"
            placeholder="Your website URL"
            {...register("website")}
            error={errors.website?.message}
          />

          <TextInput
            label="Date of Birth"
            placeholder="DD/MM/YYYY"
            type="date"
            {...register("birthDate")}
            error={errors.birthDate?.message}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-black hover:bg-gray-900"
              loading={isLoading}
            >
              Save
            </Button>
          </div>
        </Stack>
      </form>
    </Modal>
  );
}

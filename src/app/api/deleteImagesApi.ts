import { useMutation } from "@tanstack/react-query";
import { axiosInstance } from "@/app/api/axiosInstance";

export interface DeleteImagesResponse {
  message: string;
  deletedAvatar: boolean;
  deletedBackground: boolean;
}

export interface DeleteImagesDto {
  deleteAvatar?: boolean;
  deleteBackground?: boolean;
}

export const deleteImages = async (
  dto: DeleteImagesDto
): Promise<DeleteImagesResponse> => {
  const response = await axiosInstance.delete("/profiles/images", {
    data: dto,
  });

  return response.data;
};

export const useDeleteImages = () => {
  return useMutation<DeleteImagesResponse, Error, DeleteImagesDto>({
    mutationFn: deleteImages,
  });
};

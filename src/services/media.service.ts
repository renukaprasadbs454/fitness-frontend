import { authedRequest, authedUpload } from "./httpClient";
import type { PickedImage } from "@/utils/imagePicker";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type MediaType = "PROFILE_IMAGE" | "PROGRESS_IMAGE" | "COACH_IMAGE" | "CONTENT_IMAGE";

export type Media = {
  id: string;
  userId: string;
  type: MediaType;
  url: string;
  storageKey: string;
  mimeType: string | null;
  sizeBytes: number | null;
  createdAt: string;
  angle?: "FRONT" | "BACK" | "LEFT" | "RIGHT" | null;
  sessionId?: string | null;
};

export async function uploadFile(image: PickedImage, type: MediaType): Promise<Media> {
  const response = await authedUpload<ApiEnvelope<Media>>({
    path: "/uploads",
    fields: { type },
    file: { uri: image.uri, name: image.name, mimeType: image.mimeType }
  });
  return response.data;
}

export async function deleteMedia(mediaId: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: `/uploads/${mediaId}`, method: "DELETE" });
}

export async function deleteProfileImage(): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: "/uploads/profile-image", method: "DELETE" });
}

import { authedRequest, authedUpload } from "./httpClient";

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
};

function inferFileName(uri: string) {
  const segment = uri.split("/").pop() ?? "upload.jpg";
  return segment.includes(".") ? segment : `${segment}.jpg`;
}

function inferMimeType(fileName: string) {
  if (fileName.endsWith(".png")) return "image/png";
  if (fileName.endsWith(".webp")) return "image/webp";
  if (fileName.endsWith(".heic")) return "image/heic";
  return "image/jpeg";
}

export async function uploadFile(uri: string, type: MediaType): Promise<Media> {
  const name = inferFileName(uri);
  const mimeType = inferMimeType(name);

  const response = await authedUpload<ApiEnvelope<Media>>({
    path: "/uploads",
    fields: { type },
    file: { uri, name, mimeType }
  });
  return response.data;
}

export async function deleteMedia(mediaId: string): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: `/uploads/${mediaId}`, method: "DELETE" });
}

export async function deleteProfileImage(): Promise<void> {
  await authedRequest<ApiEnvelope<null>>({ path: "/uploads/profile-image", method: "DELETE" });
}

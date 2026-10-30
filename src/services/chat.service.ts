import { authedRequest, authedUpload } from "./httpClient";
import type { PickedImage } from "@/utils/imagePicker";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type ChatMessageType = "TEXT" | "IMAGE";
export type ChatMessageStatus = "SENT" | "DELIVERED" | "SEEN";

export type ChatMessage = {
  id: string;
  roomId: string;
  senderId: string;
  type: ChatMessageType;
  body: string | null;
  imageUrl: string | null;
  status: ChatMessageStatus;
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
};

export type ChatRoomSummary = {
  id: string;
  participant: { id: string; name: string; avatarUrl: string | null };
  lastMessage: ChatMessage | null;
  lastMessageAt: string | null;
  unreadCount: number;
  /** False for history that remains readable after the coach assignment ends. */
  canSend?: boolean;
  isArchived?: boolean;
};

export async function getRooms(): Promise<ChatRoomSummary[]> {
  const response = await authedRequest<ApiEnvelope<ChatRoomSummary[]>>({ path: "/chat/rooms" });
  return response.data;
}

export async function createRoom(participantId: string) {
  const response = await authedRequest<ApiEnvelope<{ id: string }>>({
    path: "/chat/rooms",
    method: "POST",
    body: { participantId }
  });
  return response.data;
}

export async function getMessages(roomId: string, params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const response = await authedRequest<ApiEnvelope<ChatMessage[]>>({
    path: `/chat/rooms/${roomId}/messages${query.toString() ? `?${query}` : ""}`
  });
  return { items: response.data, meta: response.meta };
}

export async function sendTextMessage(roomId: string, body: string): Promise<ChatMessage> {
  const response = await authedUpload<ApiEnvelope<ChatMessage>>({
    path: `/chat/rooms/${roomId}/messages`,
    fields: { type: "TEXT", body }
  });
  return response.data;
}

export async function sendImageMessage(roomId: string, image: PickedImage): Promise<ChatMessage> {
  const response = await authedUpload<ApiEnvelope<ChatMessage>>({
    path: `/chat/rooms/${roomId}/messages`,
    fields: { type: "IMAGE" },
    file: { uri: image.uri, name: image.name, mimeType: image.mimeType }
  });
  return response.data;
}

export async function markSeen(roomId: string) {
  await authedRequest({ path: `/chat/rooms/${roomId}/seen`, method: "PATCH" });
}

/**
 * Clears this room's chat history on the caller's side only — mirrors the
 * backend's per-viewer clear (like WhatsApp), not a delete for both sides.
 */
export async function clearMessages(roomId: string): Promise<void> {
  await authedRequest({ path: `/chat/rooms/${roomId}/messages`, method: "DELETE" });
}

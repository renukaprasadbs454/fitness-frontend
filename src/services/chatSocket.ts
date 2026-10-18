import { io, type Socket } from "socket.io-client";
import { getApiOrigin } from "./apiClient";
import type { ChatMessage } from "./chat.service";

let socket: Socket | null = null;

export function connectChatSocket(accessToken: string): Socket {
  if (socket?.connected || socket?.active) {
    return socket;
  }

  socket = io(`${getApiOrigin()}/chat`, {
    auth: { token: accessToken },
    transports: ["websocket"],
    forceNew: true
  });

  return socket;
}

export function joinRoom(roomId: string) {
  socket?.emit("room:join", { roomId });
}

export function leaveRoom(roomId: string) {
  socket?.emit("room:leave", { roomId });
}

export function sendTyping(roomId: string, isTyping: boolean) {
  socket?.emit("typing", { roomId, isTyping });
}

export function sendMessage(roomId: string, body: string): Promise<{ ok: boolean; message?: ChatMessage; error?: string }> {
  return new Promise((resolve) => {
    if (!socket?.connected) {
      resolve({ ok: false, error: "Not connected" });
      return;
    }

    socket.emit("message:send", { roomId, type: "TEXT", body }, (ack: { ok: boolean; message?: ChatMessage; error?: string }) => {
      resolve(ack);
    });
  });
}

export function markDelivered(roomId: string) {
  socket?.emit("message:delivered", { roomId });
}

export function markSeenViaSocket(roomId: string) {
  socket?.emit("message:seen", { roomId });
}

export function onMessageNew(handler: (message: ChatMessage) => void) {
  socket?.on("message:new", handler);
  return () => socket?.off("message:new", handler);
}

export function onMessageStatus(handler: (payload: { roomId: string; status: string; by?: string }) => void) {
  socket?.on("message:status", handler);
  return () => socket?.off("message:status", handler);
}

export function onTyping(handler: (payload: { roomId: string; userId: string; isTyping: boolean }) => void) {
  socket?.on("typing", handler);
  return () => socket?.off("typing", handler);
}

export function onPresenceUpdate(handler: (payload: { userId: string; online: boolean }) => void) {
  socket?.on("presence:update", handler);
  return () => socket?.off("presence:update", handler);
}

export function isSocketConnected() {
  return Boolean(socket?.connected);
}

export function disconnectChatSocket() {
  socket?.disconnect();
  socket = null;
}

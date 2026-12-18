import { io, type Socket } from "socket.io-client";
import { getApiOrigin } from "./apiClient";
import type { ChatMessage } from "./chat.service";

let socket: Socket | null = null;
let socketToken: string | null = null;
const joinedRoomIds = new Set<string>();
const membershipListeners = new Set<() => void>();

function notifyMembershipRequired() {
  membershipListeners.forEach((listener) => listener());
}

export function onChatMembershipRequired(listener: () => void) {
  membershipListeners.add(listener);
  return () => { membershipListeners.delete(listener); };
}

export function connectChatSocket(accessToken: string): Socket {
  if (socket && socketToken === accessToken && (socket.connected || socket.active)) {
    return socket;
  }

  socket?.removeAllListeners();
  socket?.disconnect();

  const createdSocket = io(`${getApiOrigin()}/chat`, {
    auth: { token: accessToken },
    transports: ["websocket", "polling"],
    // Some carrier / proxy paths block WebSocket upgrades. Let Socket.IO
    // fall back to long-polling so chat remains live through those proxies.
    tryAllTransports: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000
  });
  socket = createdSocket;
  socketToken = accessToken;
  createdSocket.on("connect", () => {
    for (const roomId of joinedRoomIds) socket?.emit("room:join", { roomId });
  });
  createdSocket.on("connect_error", (error) => {
    if ((error as Error & { data?: { code?: string } }).data?.code === "MEMBERSHIP_REQUIRED") {
      notifyMembershipRequired();
      return;
    }
    if (!/token/i.test(error.message)) return;
    void import("@/services/httpClient").then(({ refreshAccessTokenForLiveConnection }) => refreshAccessTokenForLiveConnection())
      .then((freshToken) => {
        if (freshToken && socket === createdSocket) {
          socketToken = freshToken;
          createdSocket.auth = { token: freshToken };
          createdSocket.disconnect();
          createdSocket.connect();
        }
      })
      .catch(() => undefined);
  });
  createdSocket.on("membership:required", notifyMembershipRequired);

  return socket;
}

export function joinRoom(roomId: string) {
  joinedRoomIds.add(roomId);
  if (socket?.connected) socket.emit("room:join", { roomId });
  else socket?.once("connect", () => socket?.emit("room:join", { roomId }));
}

export function leaveRoom(roomId: string) {
  joinedRoomIds.delete(roomId);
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

    socket.emit("message:send", { roomId, type: "TEXT", body }, (ack: { ok: boolean; message?: ChatMessage; error?: string; code?: string }) => {
      if (ack?.code === "MEMBERSHIP_REQUIRED") notifyMembershipRequired();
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

export function onSocketConnect(handler: () => void) {
  const current = socket;
  if (!current) return () => undefined;
  current.on("connect", handler);
  if (current.connected) handler();
  return () => { current.off("connect", handler); };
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
  socketToken = null;
  joinedRoomIds.clear();
}

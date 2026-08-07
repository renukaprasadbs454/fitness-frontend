import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ChatBubble } from "@/components/ChatBubble";
import { useAppStore } from "@/store/appStore";
import { getRooms, getMessages, sendTextMessage, sendImageMessage, markSeen, type ChatMessage, type ChatRoomSummary } from "@/services/chat.service";
import { resolveMediaUrl } from "@/services/apiClient";
import {
  connectChatSocket,
  disconnectChatSocket,
  joinRoom,
  onMessageNew,
  onPresenceUpdate,
  onTyping,
  sendMessage as sendSocketMessage,
  sendTyping,
  isSocketConnected
} from "@/services/chatSocket";
import { pickImageFromLibrary } from "@/utils/imagePicker";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function ChatScreen() {
  const authUser = useAppStore((state) => state.authUser);
  const accessToken = useAppStore((state) => state.authSession?.accessToken);
  const currentUserId = authUser?.id;

  const [room, setRoom] = useState<ChatRoomSummary>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      (async () => {
        const rooms = await getRooms().catch(() => []);
        if (cancelled) return;

        const activeRoom = rooms[0];
        setRoom(activeRoom);

        if (!activeRoom) {
          setIsLoading(false);
          return;
        }

        const { items } = await getMessages(activeRoom.id).catch(() => ({ items: [] as ChatMessage[] }));
        if (cancelled) return;
        setMessages(items);
        setIsLoading(false);
        markSeen(activeRoom.id).catch(() => undefined);

        if (accessToken) {
          connectChatSocket(accessToken);
          joinRoom(activeRoom.id);
        }
      })();

      return () => {
        cancelled = true;
        disconnectChatSocket();
      };
    }, [accessToken])
  );

  useEffect(() => {
    if (!room) return;

    const offMessage = onMessageNew((message) => {
      if (message.roomId !== room.id) return;
      setMessages((current) => [...current, message]);
      markSeen(room.id).catch(() => undefined);
    });

    const offTyping = onTyping((payload) => {
      if (payload.roomId !== room.id || payload.userId === currentUserId) return;
      setIsOtherTyping(payload.isTyping);
    });

    const offPresence = onPresenceUpdate((payload) => {
      if (payload.userId === room.participant.id) {
        setIsOnline(payload.online);
      }
    });

    return () => {
      offMessage?.();
      offTyping?.();
      offPresence?.();
    };
  }, [room, currentUserId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);

    return () => clearTimeout(timer);
  }, [messages]);

  const handleChangeDraft = (text: string) => {
    setDraft(text);

    if (!room) return;
    sendTyping(room.id, true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => sendTyping(room.id, false), 1500);
  };

  const handleSend = async () => {
    const trimmed = draft.trim();

    if (!trimmed || !room) {
      return;
    }

    setDraft("");
    sendTyping(room.id, false);

    if (isSocketConnected()) {
      const ack = await sendSocketMessage(room.id, trimmed);
      if (ack.ok && ack.message) {
        setMessages((current) => [...current, ack.message!]);
        return;
      }
    }

    try {
      const message = await sendTextMessage(room.id, trimmed);
      setMessages((current) => [...current, message]);
    } catch {
      // Best-effort — leave the draft cleared; the user can retype if this failed.
    }
  };

  const handleAttachImage = async () => {
    if (!room) return;
    const uri = await pickImageFromLibrary();
    if (!uri) return;

    try {
      const message = await sendImageMessage(room.id, uri);
      setMessages((current) => [...current, message]);
    } catch {
      // Best-effort — image upload failures are non-fatal to the chat flow.
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#EAF4FF]">
        <ActivityIndicator color="#2563EB" />
      </View>
    );
  }

  if (!room) {
    return (
      <View className="flex-1 items-center justify-center bg-[#EAF4FF] px-8">
        <MaterialCommunityIcons name="chat-outline" size={40} color="#94A3B8" />
        <Text className="mt-3 text-center text-base text-slate-600">
          No conversations yet. Book a session with a coach to start chatting.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-[#EAF4FF]">
      <View className={`flex-1 bg-[#EAF4FF] ${WEB_CONTAINED_2XL}`}>
        <LinearGradient colors={["#0D1B2A", "#1D4ED8"]} className="px-5 pb-5 pt-16">
          <Text className="text-xl font-semibold text-white">{room.participant.name}</Text>
          <Text className={`mt-1 text-sm ${isOnline ? "text-emerald-300" : "text-slate-300"}`}>{isOnline ? "Online" : "Offline"}</Text>
        </LinearGradient>
        <FlatList
          ref={listRef}
          contentContainerClassName="px-4 pb-28 pt-4"
          data={messages}
          keyExtractor={(item) => item.id}
          windowSize={10}
          maxToRenderPerBatch={12}
          initialNumToRender={20}
          removeClippedSubviews
          onScrollToIndexFailed={() => undefined}
          ListHeaderComponent={
            <View className="mb-4 self-center rounded-full bg-white/90 px-4 py-2">
              <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-slate-500">Today</Text>
            </View>
          }
          renderItem={({ item: message }) => (
            <ChatBubble
              text={message.body ?? undefined}
              sender={message.senderId === currentUserId ? "user" : "coach"}
              time={formatTime(message.createdAt)}
              imageUrl={resolveMediaUrl(message.imageUrl)}
            />
          )}
          ListFooterComponent={
            isOtherTyping ? (
              <View className="mt-2 self-start rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-sm text-slate-500">{room.participant.name} is typing...</Text>
              </View>
            ) : null
          }
        />
        <View className="absolute bottom-0 left-0 right-0 flex-row items-center border-t border-white/80 bg-white px-4 py-4">
          <Pressable onPress={handleAttachImage} className="mr-2 h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            <MaterialCommunityIcons name="image-outline" size={22} color="#475569" />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={handleChangeDraft}
            placeholder="Type a message"
            placeholderTextColor="#94A3B8"
            className="mr-3 h-12 flex-1 rounded-full bg-slate-100 px-4 text-base text-slate-900"
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <Pressable
            onPress={handleSend}
            style={({ pressed }) => ({
              transform: [{ scale: pressed ? 0.96 : 1 }],
              opacity: draft.trim() ? 1 : 0.65
            })}
            className="h-12 w-12 items-center justify-center rounded-full bg-primary"
          >
            <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

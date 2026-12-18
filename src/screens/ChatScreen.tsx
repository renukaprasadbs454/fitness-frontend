import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";
import { ChatBubble } from "@/components/ChatBubble";
import { useAppStore } from "@/store/appStore";
import { getRooms, getMessages, sendTextMessage, sendImageMessage, markSeen, clearMessages, type ChatMessage, type ChatRoomSummary } from "@/services/chat.service";
import { resolveMediaUrl } from "@/services/apiClient";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import {
  connectChatSocket,
  joinRoom,
  onMessageNew,
  onPresenceUpdate,
  onTyping,
  onSocketConnect,
  onChatMembershipRequired,
  leaveRoom,
  sendMessage as sendSocketMessage,
  sendTyping,
  isSocketConnected
} from "@/services/chatSocket";
import { pickImage } from "@/utils/imagePicker";
import { requiresMembership } from "@/services/package.service";
import { RemoteImage } from "@/components/RemoteImage";
import { getAuthErrorMessage } from "@/services/auth.service";
import { markNotificationsByTypeRead } from "@/services/notification.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function isSameDay(a: string, b: string) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function formatDateLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString([], {
    month: "long",
    day: "numeric",
    year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined
  });
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map<string, ChatMessage>();
  current.forEach((message) => byId.set(message.id, message));
  incoming.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

type ListItem =
  | { type: "date"; id: string; label: string }
  | { type: "message"; id: string; message: ChatMessage; showAvatar: boolean; isLastInGroup: boolean };

function buildListItems(messages: ChatMessage[]): ListItem[] {
  const result: ListItem[] = [];

  messages.forEach((message, index) => {
    const prev = messages[index - 1];
    const next = messages[index + 1];

    if (!prev || !isSameDay(prev.createdAt, message.createdAt)) {
      result.push({ type: "date", id: `date-${message.id}`, label: formatDateLabel(message.createdAt) });
    }

    const groupedWithPrev = !!prev && prev.senderId === message.senderId && isSameDay(prev.createdAt, message.createdAt);
    const groupedWithNext = !!next && next.senderId === message.senderId && isSameDay(next.createdAt, message.createdAt);

    result.push({
      type: "message",
      id: message.id,
      message,
      showAvatar: !groupedWithPrev,
      isLastInGroup: !groupedWithNext
    });
  });

  return result;
}

function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const animations = dots.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 150),
          Animated.timing(value, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(value, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay((2 - index) * 150)
        ])
      )
    );
    animations.forEach((anim) => anim.start());
    return () => animations.forEach((anim) => anim.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View className="flex-row items-center">
      {dots.map((value, index) => (
        <Animated.View
          key={index}
          style={{
            height: 6,
            width: 6,
            borderRadius: 3,
            marginRight: index < 2 ? 4 : 0,
            backgroundColor: "#94A3B8",
            opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
            transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }]
          }}
        />
      ))}
    </View>
  );
}

export function ChatScreen() {
  const isFocused = useIsFocused();
  const authUser = useAppStore((state) => state.authUser);
  const accessToken = useAppStore((state) => state.authSession?.accessToken);
  const currentUserId = authUser?.id;
  const isCoach = authUser?.role === "COACH";
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Chats opened from elsewhere (e.g. the chat button on a session) arrive with a roomId.
  const route = useRoute<RouteProp<MainTabParamList, "Chat">>();
  const tabNavigation = useNavigation<BottomTabNavigationProp<MainTabParamList, "Chat">>();
  const routeRef = useRef(route);
  routeRef.current = route;
  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const chatReadSyncTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [room, setRoom] = useState<ChatRoomSummary>();
  const roomRef = useRef<ChatRoomSummary | undefined>(undefined);
  roomRef.current = room;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [isSendingImage, setIsSendingImage] = useState(false);
  const listRef = useRef<FlatList<ListItem>>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const syncChatNotificationReadState = useCallback(async (roomId: string) => {
    await markSeen(roomId).catch(() => undefined);
    clearTimeout(chatReadSyncTimerRef.current);
    chatReadSyncTimerRef.current = setTimeout(() => {
      void getRooms().then((latestRooms) => {
        setRooms(latestRooms);
        if (latestRooms.length > 0 && latestRooms.every((item) => item.unreadCount === 0)) {
          markNotificationsByTypeRead("COACH_MESSAGE").catch(() => undefined);
        }
      }).catch(() => undefined);
    }, 350);
  }, []);

  const openRoom = useCallback(
    async (activeRoom: ChatRoomSummary, isCancelled: () => boolean = () => false) => {
      // Create the socket before publishing the selected room. The message
      // subscription effect runs as soon as room state changes; previously
      // it ran before a socket existed and silently missed every event.
      if (accessToken) connectChatSocket(accessToken);
      if (roomRef.current && roomRef.current.id !== activeRoom.id) leaveRoom(roomRef.current.id);
      setRoom(activeRoom);
      setIsOtherTyping(false);
      if (accessToken) joinRoom(activeRoom.id);

      const { items } = await getMessages(activeRoom.id).catch(() => ({ items: [] as ChatMessage[] }));
      if (isCancelled()) return;
      setMessages((current) => mergeMessages(current, items));
      setIsLoading(false);
      void syncChatNotificationReadState(activeRoom.id);
      setRooms((current) => current.map((r) => (r.id === activeRoom.id ? { ...r, unreadCount: 0 } : r)));
    },
    [accessToken, syncChatNotificationReadState]
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const offMembershipRequired = onChatMembershipRequired(() => {
        if (!cancelled) navigation.navigate("Packages");
      });

      (async () => {
        const list = await getRooms().catch((error) => {
          if (!cancelled && requiresMembership(error)) navigation.navigate("Packages");
          return [];
        });
        if (cancelled) return;
        setRooms(list);

        // Priority: the room we were sent to, then the one already open, then the latest.
        const wantedId = routeRef.current.params?.roomId;
        const activeRoom = list.find((r) => r.id === wantedId) ?? list.find((r) => r.id === roomRef.current?.id) ?? list[0];
        if (wantedId) tabNavigation.setParams({ roomId: undefined });

        if (!activeRoom) {
          setRoom(undefined);
          setIsLoading(false);
          return;
        }

        await openRoom(activeRoom, () => cancelled);
      })();

      return () => {
        cancelled = true;
        offMembershipRequired();
        clearTimeout(chatReadSyncTimerRef.current);
        if (roomRef.current) leaveRoom(roomRef.current.id);
      };
    }, [navigation, openRoom, tabNavigation])
  );

  useEffect(() => {
    if (!room || !isFocused) return;

    const offMessage = onMessageNew((message) => {
      if (message.roomId !== room.id) return;
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      void syncChatNotificationReadState(room.id);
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
  }, [room, currentUserId, isFocused, syncChatNotificationReadState]);

  // Recover messages sent while the device was offline and reconnecting.
  const activeRoomId = room?.id;
  useEffect(() => {
    if (!activeRoomId || !isFocused) return;
    const refreshHistory = () => {
      joinRoom(activeRoomId);
      void getMessages(activeRoomId).then(({ items }) => {
        setMessages((current) => mergeMessages(current, items));
      }).catch(() => undefined);
    };
    const offConnect = onSocketConnect(refreshHistory);
    return offConnect;
  }, [activeRoomId, isFocused]);

  const listItems = useMemo(() => buildListItems(messages), [messages]);

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);

    return () => clearTimeout(timer);
  }, [listItems, isOtherTyping]);

  const handleChangeDraft = (text: string) => {
    setDraft(text);

    if (!room) return;
    sendTyping(room.id, true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => sendTyping(room.id, false), 1500);
  };

  const handleSend = async () => {
    const trimmed = draft.trim();

    if (!trimmed || !room || room.canSend === false) {
      return;
    }

    setDraft("");
    sendTyping(room.id, false);

    if (isSocketConnected()) {
      const ack = await sendSocketMessage(room.id, trimmed);
      if (ack.ok && ack.message) {
        setMessages((current) => current.some((item) => item.id === ack.message!.id) ? current : [...current, ack.message!]);
        return;
      }
    }

    try {
      const message = await sendTextMessage(room.id, trimmed);
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    } catch {
      setDraft(trimmed);
      notify("Message not sent", "Check your connection and try again.");
    }
  };

  const handleClearChat = () => {
    if (!room) return;

    confirmAction(
      "Clear chat?",
      "This clears the conversation on your side only — it stays visible for the other person.",
      async () => {
        try {
          await clearMessages(room.id);
          setMessages([]);
        } catch {
          notify("Unable to clear chat", "Please try again.");
        }
      },
      "Clear"
    );
  };

  const handleAttachImage = async () => {
    if (!room || room.canSend === false) return;
    const image = await pickImage();
    if (!image) return;

    setIsSendingImage(true);

    try {
      const message = await sendImageMessage(room.id, image);
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    } catch (error) {
      if (requiresMembership(error)) {
        navigation.navigate("Packages");
        return;
      }
      notify("Photo not sent", getAuthErrorMessage(error, "We couldn't send that photo. Please try again."));
    } finally {
      setIsSendingImage(false);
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
        <MaterialCommunityIcons name="chat-outline" size={48} color="#94A3B8" />
        <Text className="mt-3 text-center text-base text-slate-600">No conversations yet.</Text>
        {isCoach ? (
          <Text className="mt-2 text-center text-sm text-muted">Clients you book sessions with will appear here.</Text>
        ) : (
          <>
            <Text className="mt-2 mb-4 text-center text-sm text-muted">Chats appear here once you book a session with a coach.</Text>
            <Pressable onPress={() => navigation.navigate("Coaches")} className="rounded-full bg-primary px-5 py-3">
              <Text className="font-semibold text-white">Find a Coach to Book</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  const participantAvatarUrl = resolveMediaUrl(room.participant.avatarUrl);
  const participantInitial = getInitial(room.participant.name);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-[#EAF4FF]">
      <View className={`flex-1 bg-[#EAF4FF] ${WEB_CONTAINED_2XL}`}>
        <LinearGradient colors={["#0D1B2A", "#1D4ED8"]} className="flex-row items-center px-5 pb-5 pt-16">
          <View className="relative mr-3">
            <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/15">
              {participantAvatarUrl ? (
                <RemoteImage uri={participantAvatarUrl} compact fallbackIcon="account" fallbackColor="#FFFFFF" className="h-full w-full bg-transparent" />
              ) : (
                <Text className="text-base font-bold text-white">{participantInitial}</Text>
              )}
            </View>
            <View
              className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#0D1B2A] ${isOnline ? "bg-emerald-400" : "bg-slate-500"}`}
            />
          </View>
          <View className="flex-1">
            <Text className="text-xl font-semibold text-white">{room.participant.name}</Text>
            <Text className={`mt-0.5 text-sm ${isOnline ? "text-emerald-300" : "text-slate-300"}`}>{isOnline ? "Online" : "Offline"}</Text>
          </View>
          <Pressable
            onPress={handleClearChat}
            hitSlop={8}
            accessibilityLabel="Clear chat"
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10"
          >
            <MaterialCommunityIcons name="delete-sweep-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </LinearGradient>
        {room.canSend === false ? (
          <View className="border-b border-amber-200 bg-amber-50 px-5 py-3">
            <Text className="text-sm font-medium text-amber-900">This chat is read-only because your coach assignment changed. You can still view the conversation history.</Text>
          </View>
        ) : null}
        {rooms.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="grow-0 border-b border-white/70 bg-white/60"
            contentContainerClassName="px-4 py-2"
          >
            {rooms.map((r) => {
              const active = r.id === room.id;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => (active ? undefined : openRoom(r))}
                  accessibilityRole="button"
                  accessibilityLabel={`Open chat with ${r.participant.name}`}
                  className={`mr-2 flex-row items-center rounded-full px-4 py-2 ${active ? "bg-primary" : "bg-white"}`}
                >
                  <Text className={`text-sm font-semibold ${active ? "text-white" : "text-slate-700"}`}>{r.participant.name}{r.isArchived ? " · Past coach" : ""}</Text>
                  {!active && r.unreadCount > 0 ? (
                    <View className="ml-2 h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1.5">
                      <Text className="text-[11px] font-bold text-white">{r.unreadCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        <FlatList
          ref={listRef}
          contentContainerClassName="px-4 pb-28 pt-4"
          data={listItems}
          keyExtractor={(item) => item.id}
          windowSize={10}
          maxToRenderPerBatch={12}
          initialNumToRender={20}
          removeClippedSubviews
          onScrollToIndexFailed={() => undefined}
          renderItem={({ item }) => {
            if (item.type === "date") {
              return (
                <View className="mb-4 mt-2 self-center rounded-full bg-white/90 px-4 py-2">
                  <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-slate-500">{item.label}</Text>
                </View>
              );
            }

            const { message, showAvatar, isLastInGroup } = item;

            return (
              <ChatBubble
                text={message.body ?? undefined}
                sender={message.senderId === currentUserId ? "user" : "coach"}
                time={formatTime(message.createdAt)}
                imageUrl={resolveMediaUrl(message.imageUrl)}
                status={message.status}
                avatarUrl={participantAvatarUrl}
                avatarInitial={participantInitial}
                showAvatar={showAvatar}
                isLastInGroup={isLastInGroup}
              />
            );
          }}
          ListFooterComponent={
            isOtherTyping ? (
              <View className="mt-1 flex-row items-center">
                <View className="mr-2 w-7 items-center justify-center">
                  <View className="h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-slate-200">
                    {participantAvatarUrl ? (
                      <RemoteImage uri={participantAvatarUrl} compact fallbackIcon="account" className="h-full w-full" />
                    ) : (
                      <Text className="text-xs font-bold text-slate-500">{participantInitial}</Text>
                    )}
                  </View>
                </View>
                <View className="rounded-[24px] bg-white px-4 py-3.5 shadow-soft shadow-slate-900/5" style={{ borderBottomLeftRadius: 6 }}>
                  <TypingDots />
                </View>
              </View>
            ) : null
          }
        />
        <View className="absolute bottom-0 left-0 right-0 flex-row items-end border-t border-white/80 bg-white px-4 py-3">
          <Pressable
            onPress={handleAttachImage}
            disabled={isSendingImage || room.canSend === false}
            accessibilityRole="button"
            accessibilityLabel="Send a photo"
            className="mb-1 mr-2 h-11 w-11 items-center justify-center rounded-full bg-slate-100"
            style={{ opacity: isSendingImage ? 0.6 : 1 }}
          >
            {isSendingImage ? <ActivityIndicator size="small" color="#475569" /> : <MaterialCommunityIcons name="image-outline" size={22} color="#475569" />}
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={handleChangeDraft}
            editable={room.canSend !== false}
            placeholder={room.canSend === false ? "Chat history is read-only" : "Type a message"}
            placeholderTextColor="#94A3B8"
            multiline
            className="mr-3 flex-1 rounded-[22px] bg-slate-100 px-4 py-3 text-base text-slate-900"
            style={{ maxHeight: 120 }}
            returnKeyType="default"
          />
          <Pressable
            onPress={handleSend}
            disabled={!draft.trim() || room.canSend === false}
            style={({ pressed }) => ({
              transform: [{ scale: pressed ? 0.96 : 1 }],
              opacity: draft.trim() ? 1 : 0.65
            })}
            className="mb-1 h-11 w-11 items-center justify-center rounded-full bg-primary"
          >
            <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

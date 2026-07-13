import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import chat from "@/mocks/chat.json";
import { ChatBubble } from "@/components/ChatBubble";

export function ChatScreen() {
  const [messages, setMessages] = useState(chat);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);

    return () => clearTimeout(timer);
  }, [messages]);

  const handleSend = () => {
    const trimmed = draft.trim();

    if (!trimmed) {
      return;
    }

    setMessages((current) => [
      ...current,
      {
        id: `user-${Date.now()}`,
        text: trimmed,
        sender: "user",
        time: new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit"
        })
      }
    ]);
    setDraft("");
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-[#EAF4FF]">
      <View className="flex-1 bg-[#EAF4FF]">
        <LinearGradient colors={["#0D1B2A", "#1D4ED8"]} className="px-5 pb-5 pt-16">
          <Text className="text-xl font-semibold text-white">Rahul Sharma</Text>
          <Text className="mt-1 text-sm text-emerald-300">Online</Text>
        </LinearGradient>
        <ScrollView ref={scrollRef} contentContainerClassName="px-4 pb-28 pt-4">
          <View className="mb-4 self-center rounded-full bg-white/90 px-4 py-2">
            <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-slate-500">Today</Text>
          </View>
          {messages.map((message) => (
            <ChatBubble
              key={message.id}
              text={message.text}
              sender={message.sender as "coach" | "user"}
              time={message.time}
              image={message.image}
              voice={message.voice}
            />
          ))}
          <View className="mt-2 self-start rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-500">Rahul is typing...</Text>
          </View>
        </ScrollView>
        <View className="absolute bottom-0 left-0 right-0 flex-row items-center border-t border-white/80 bg-white px-4 py-4">
          <TextInput
            value={draft}
            onChangeText={setDraft}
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

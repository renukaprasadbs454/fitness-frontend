import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

type Props = {
  text: string;
  sender: "coach" | "user";
  time: string;
  image?: boolean;
  voice?: boolean;
};

export function ChatBubble({ text, sender, time, image, voice }: Props) {
  const isUser = sender === "user";
  return (
    <View className={`mb-3 ${isUser ? "items-end" : "items-start"}`}>
      <View className={`max-w-[82%] rounded-[28px] px-4 py-3 shadow-soft shadow-slate-900/5 ${isUser ? "bg-primary" : "bg-white"}`}>
        {image ? (
          <View className="mb-3 h-32 rounded-[20px] bg-sky-100" />
        ) : null}
        {voice ? (
          <View className="mb-2 flex-row items-center">
            <MaterialCommunityIcons name="waveform" size={18} color={isUser ? "#fff" : "#2563EB"} />
            <View className="mx-3 h-1 flex-1 rounded-full bg-slate-200" />
            <Text className={`${isUser ? "text-white" : "text-slate-700"}`}>0:24</Text>
          </View>
        ) : null}
        <Text className={`text-sm leading-5 ${isUser ? "text-white" : "text-slate-800"}`}>{text}</Text>
      </View>
      <Text className="mt-1 px-1 text-xs text-slate-400">{time}</Text>
    </View>
  );
}

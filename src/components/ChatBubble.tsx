import { Text, View } from "react-native";
import { Image } from "expo-image";

type Props = {
  text?: string;
  sender: "coach" | "user";
  time: string;
  imageUrl?: string;
};

export function ChatBubble({ text, sender, time, imageUrl }: Props) {
  const isUser = sender === "user";
  return (
    <View className={`mb-3 ${isUser ? "items-end" : "items-start"}`}>
      <View className={`max-w-[82%] rounded-[28px] px-4 py-3 shadow-soft shadow-slate-900/5 ${isUser ? "bg-primary" : "bg-white"}`}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} className="mb-3 h-40 w-56 rounded-[20px]" contentFit="cover" transition={150} />
        ) : null}
        {text ? <Text className={`text-sm leading-5 ${isUser ? "text-white" : "text-slate-800"}`}>{text}</Text> : null}
      </View>
      <Text className="mt-1 px-1 text-xs text-slate-400">{time}</Text>
    </View>
  );
}


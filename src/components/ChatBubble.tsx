import { Text, View } from "react-native";
import { Image } from "expo-image";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ChatMessageStatus } from "@/services/chat.service";

type Props = {
  text?: string;
  sender: "coach" | "user";
  time: string;
  imageUrl?: string;
  status?: ChatMessageStatus;
  avatarUrl?: string;
  avatarInitial?: string;
  showAvatar?: boolean;
  isLastInGroup?: boolean;
};

function ReadReceipt({ status }: { status: ChatMessageStatus }) {
  if (status === "SEEN") {
    return <MaterialCommunityIcons name="check-all" size={14} color="#FFFFFF" />;
  }
  if (status === "DELIVERED") {
    return <MaterialCommunityIcons name="check-all" size={14} color="rgba(255,255,255,0.55)" />;
  }
  return <MaterialCommunityIcons name="check" size={14} color="rgba(255,255,255,0.55)" />;
}

function Avatar({ avatarUrl, initial }: { avatarUrl?: string; initial: string }) {
  return (
    <View className="h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-slate-200">
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} className="h-full w-full" contentFit="cover" />
      ) : (
        <Text className="text-xs font-bold text-slate-500">{initial}</Text>
      )}
    </View>
  );
}

export function ChatBubble({
  text,
  sender,
  time,
  imageUrl,
  status,
  avatarUrl,
  avatarInitial,
  showAvatar = true,
  isLastInGroup = true
}: Props) {
  const isUser = sender === "user";

  return (
    <View className={`flex-row ${isUser ? "justify-end" : "justify-start"} ${isLastInGroup ? "mb-3" : "mb-1"}`}>
      {!isUser ? (
        <View className="mr-2 w-7 items-center justify-end">{showAvatar ? <Avatar avatarUrl={avatarUrl} initial={avatarInitial ?? "?"} /> : null}</View>
      ) : null}

      <View className={`max-w-[78%] ${isUser ? "items-end" : "items-start"}`}>
        <View
          className={`rounded-[24px] px-5 py-3.5 shadow-soft shadow-slate-900/5 ${isUser ? "bg-primary" : "bg-white"}`}
          style={{
            borderBottomRightRadius: isUser && isLastInGroup ? 6 : 24,
            borderBottomLeftRadius: !isUser && isLastInGroup ? 6 : 24
          }}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} className="mb-2 h-52 w-64 rounded-[18px]" contentFit="cover" transition={150} />
          ) : null}
          {text ? <Text className={`text-base leading-6 ${isUser ? "text-white" : "text-slate-800"}`}>{text}</Text> : null}
        </View>

        {isLastInGroup ? (
          <View className="mt-1 flex-row items-center px-1">
            <Text className="text-xs text-slate-400">{time}</Text>
            {isUser && status ? (
              <View className="ml-1">
                <ReadReceipt status={status} />
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

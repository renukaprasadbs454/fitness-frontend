import { Pressable, Text, View } from "react-native";
import { RemoteImage } from "@/components/RemoteImage";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";

type Props = {
  name: string;
  username?: string;
  goal: string;
  weight: string;
  height: string;
  profileImageUri?: string;
  onEdit?: () => void;
};

export function ProfileCard({ name, username, goal, weight, height, profileImageUri, onEdit }: Props) {
  return (
    <LinearGradient colors={["#0D1B2A", "#1D4ED8", "#06B6D4"]} className="rounded-[32px] p-5 shadow-card shadow-slate-900/10">
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          style={({ pressed }) => ({
            transform: [{ scale: pressed ? 0.96 : 1 }]
          })}
          className="absolute right-5 top-5 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/15"
        >
          <MaterialCommunityIcons name="pencil-outline" size={18} color="#FFFFFF" />
        </Pressable>
      ) : null}
      <View className="mb-4 h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white/15">
        {profileImageUri ? (
          <RemoteImage uri={profileImageUri} compact fallbackIcon="account" fallbackColor="#FFFFFF" className="h-full w-full bg-transparent" />
        ) : (
          <MaterialCommunityIcons name="account" size={28} color="#FFFFFF" />
        )}
      </View>
      <Text className="text-2xl font-bold text-white">{name}</Text>
      {username ? <Text className="text-sm text-sky-200">{`@${username}`}</Text> : null}
      <Text className="mt-1 text-sm text-sky-100">{goal || "Set your fitness goals"}</Text>
      <View className="mt-5 flex-row">
        <View className="mr-3 flex-1 rounded-[22px] bg-white/15 p-3">
          <Text className="text-xs uppercase tracking-wide text-sky-100">Weight</Text>
          <Text className="mt-1 text-lg font-semibold text-white">{weight || "—"}</Text>
        </View>
        <View className="flex-1 rounded-[22px] bg-white/15 p-3">
          <Text className="text-xs uppercase tracking-wide text-sky-100">Height</Text>
          <Text className="mt-1 text-lg font-semibold text-white">{height || "—"}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

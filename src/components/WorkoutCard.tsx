import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

type Props = {
  title: string;
  description: string;
  duration: string;
  difficulty: string;
  accent: string;
  onPress?: () => void;
};

export function WorkoutCard({ title, description, duration, difficulty, accent, onPress }: Props) {
  return (
    <Pressable onPress={onPress} className="mb-5 overflow-hidden rounded-[32px] border border-white/70 bg-white shadow-card shadow-slate-900/10">
      <LinearGradient colors={[`${accent}22`, "#ffffff"]} className="h-44 justify-between px-5 py-5">
        <View className="w-14 rounded-full bg-white/80 px-0 py-3 items-center">
          <MaterialCommunityIcons name="dumbbell" size={22} color={accent} />
        </View>
        <View className="self-start rounded-full bg-white/90 px-4 py-2">
          <Text className="text-xs font-semibold uppercase tracking-[1.2px]" style={{ color: accent }}>
            {difficulty}
          </Text>
        </View>
      </LinearGradient>
      <View className="p-5">
        <Text className="text-2xl font-bold tracking-tight text-text">{title}</Text>
        <Text className="mt-2 text-sm leading-6 text-muted">{description}</Text>
        <View className="mt-4 flex-row items-center justify-between">
          <View className="rounded-full bg-slate-100 px-4 py-2">
            <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-slate-700">{duration}</Text>
          </View>
          <Text className="text-sm font-semibold" style={{ color: accent }}>Open Program</Text>
        </View>
      </View>
    </Pressable>
  );
}

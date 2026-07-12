import { Pressable, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "@/theme/gradients";

type Props = {
  title: string;
  onPress?: () => void;
};

export function PrimaryButton({ title, onPress }: Props) {
  return (
    <Pressable onPress={onPress} className="overflow-hidden rounded-[28px] shadow-card shadow-slate-900/10">
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Text className="px-6 py-4 text-center text-base font-semibold tracking-wide text-white">{title}</Text>
      </LinearGradient>
    </Pressable>
  );
}

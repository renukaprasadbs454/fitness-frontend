import { ActivityIndicator, Pressable, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { gradients } from "@/theme/gradients";

type Props = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function PrimaryButton({ title, onPress, disabled = false, loading = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        transform: [{ scale: pressed ? 0.985 : 1 }],
        opacity: disabled ? 0.7 : 1
      })}
      className="overflow-hidden rounded-[28px] shadow-card shadow-slate-900/10"
    >
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        {loading ? (
          <ActivityIndicator className="py-4" color="#FFFFFF" />
        ) : (
          <Text className="px-6 py-4 text-center text-base font-semibold tracking-wide text-white">{title}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}


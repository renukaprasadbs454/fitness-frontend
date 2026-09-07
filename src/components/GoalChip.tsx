import { Pressable, Text } from "react-native";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

export function GoalChip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        transform: [{ scale: pressed ? 0.97 : 1 }]
      })}
      className={`mb-3 mr-3 rounded-full border px-4 py-3 ${selected ? "border-primary bg-primary" : "border-border bg-white"}`}
    >
      <Text className={`text-sm font-semibold ${selected ? "text-white" : "text-slate-900"}`}>{label}</Text>
    </Pressable>
  );
}



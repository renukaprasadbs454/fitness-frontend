import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Text, View } from "react-native";

type Props = {
  title: string;
  value: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  accent: string;
};

export function MetricCard({ title, value, icon, accent }: Props) {
  return (
    <View className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-semibold uppercase tracking-[1.3px] text-muted">{title}</Text>
          <Text className="mt-2 text-xl font-bold leading-7 text-text">{value}</Text>
        </View>
        <View className="rounded-[20px] p-3" style={{ backgroundColor: `${accent}18` }}>
          <MaterialCommunityIcons name={icon} size={22} color={accent} />
        </View>
      </View>
    </View>
  );
}

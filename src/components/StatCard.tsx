import { Text, View } from "react-native";

type Props = {
  label: string;
  value: string;
  detail?: string;
};

export function StatCard({ label, value, detail }: Props) {
  return (
    <View className="mr-3 flex-1 rounded-[28px] border border-white/70 bg-white/95 p-4 shadow-soft shadow-slate-900/5">
      <Text className="text-xs font-semibold uppercase tracking-[1.4px] text-muted">{label}</Text>
      <Text className="mt-3 text-[28px] font-bold tracking-tight text-text">{value}</Text>
      {detail ? <Text className="mt-1 text-xs leading-4 text-muted">{detail}</Text> : null}
    </View>
  );
}

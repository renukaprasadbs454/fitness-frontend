import { Text, View } from "react-native";

type Props = {
  title: string;
  coach: string;
  date: string;
  status: string;
};

export function AppointmentCard({ title, coach, date, status }: Props) {
  return (
    <View className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
      <Text className="text-lg font-bold text-text">{title}</Text>
      <Text className="mt-1 text-sm text-muted">{coach}</Text>
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-sm font-medium text-slate-700">{date}</Text>
        <Text className="rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-[1.1px] text-primary">{status}</Text>
      </View>
    </View>
  );
}

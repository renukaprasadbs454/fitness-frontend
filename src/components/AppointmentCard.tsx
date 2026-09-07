import { Text, View, Pressable } from "react-native";

type Props = {
  title: string;
  coach: string;
  sessionType?: string;
  date: string;
  time?: string;
  duration?: number;
  status: string;
  synced?: boolean;
  onReschedule?: () => void;
  onCancel?: () => void;
};

export function AppointmentCard({
  title,
  coach,
  sessionType,
  date,
  time,
  duration,
  status,
  synced = false,
  onReschedule,
  onCancel
}: Props) {
  return (
    <View className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-start justify-between">
        <View>
          <Text className="text-lg font-bold text-text">{title}</Text>
          <Text className="mt-1 text-sm text-muted">{coach}</Text>
          {sessionType ? <Text className="mt-1 text-sm text-slate-600">{sessionType}</Text> : null}
        </View>
        <View className="items-end">
          {synced ? (
            <Text className="mb-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">✓ Synced to Google Calendar</Text>
          ) : null}
          <Text className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[1.1px] text-primary">{status}</Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <View>
          <Text className="text-sm font-medium text-slate-700">{date}{time ? ` • ${time}` : ""}</Text>
          {duration ? <Text className="text-sm text-slate-500">Duration: {duration} mins</Text> : null}
        </View>
        <View className="flex-row items-center">
          {onReschedule ? (
            <Pressable onPress={onReschedule} className="mr-3 rounded-lg bg-slate-100 px-3 py-2">
              <Text className="text-sm text-slate-700">Reschedule</Text>
            </Pressable>
          ) : null}
          {onCancel ? (
            <Pressable onPress={onCancel} className="rounded-lg bg-red-50 px-3 py-2">
              <Text className="text-sm text-red-600">Cancel</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}


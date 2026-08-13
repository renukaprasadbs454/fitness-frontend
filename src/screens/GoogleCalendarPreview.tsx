import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SectionHeader } from "@/components/SectionHeader";
import { getUpcoming, type UpcomingCalendarItem } from "@/services/calendar.service";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "GoogleCalendarPreview">;

export function GoogleCalendarPreview() {
  const [events, setEvents] = useState<UpcomingCalendarItem[]>([]);
  const navigation = useNavigation<Nav>();

  useEffect(() => {
    getUpcoming()
      .then(setEvents)
      .catch(() => undefined);
  }, []);

  return (
    <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
      <View className="mb-4 flex-row items-center">
        <Pressable
          onPress={() => navigation.navigate("MainTabs", { screen: "Appointments" })}
          className="h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white shadow-soft shadow-slate-900/5"
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color="#0F172A" />
        </Pressable>
        <View className="ml-4">
          <Text className="text-3xl font-bold tracking-tight text-text">Upcoming Schedule</Text>
          <Text className="text-sm leading-6 text-muted">Your upcoming appointments at a glance.</Text>
        </View>
      </View>

      <SectionHeader title="Agenda" />

      {events.length === 0 ? (
        <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-600">No upcoming events yet.</Text>
        </View>
      ) : (
        events.map((e) => (
          <View key={e.id} className="mb-4 rounded-[20px] bg-white p-4 shadow-soft">
            <View className="mb-1 flex-row items-center">
              <MaterialCommunityIcons
                name={e.type === "WORKOUT" ? "dumbbell" : "calendar-account"}
                size={16}
                color={e.type === "WORKOUT" ? "#8B5CF6" : "#2563EB"}
              />
              <Text className="ml-2 font-bold text-text">{e.title}</Text>
            </View>
            <Text className="text-sm text-slate-600">{new Date(e.scheduledAt).toLocaleString()}</Text>
            <Text className="text-sm text-slate-500">Duration: {e.durationMinutes} mins</Text>
            {e.coach ? <Text className="text-sm text-slate-500">Coach: {e.coach}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { SectionHeader } from "@/components/SectionHeader";
import { mockCalendarService, CalendarEvent } from "@/services/mockCalendar.service";

export function GoogleCalendarPreview() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const navigation = useNavigation();

  useEffect(() => {
    (async () => {
      const ev = await mockCalendarService.getEvents();
      setEvents(ev);
    })();
  }, []);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <View className="mb-4 flex-row items-center">
        <Pressable
          onPress={() => {
            // Navigate to the Appointments tab inside MainTabs
            navigation.navigate?.("MainTabs" as never, { screen: "Appointments" } as never);
          }}
          className="h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white shadow-soft shadow-slate-900/5"
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color="#0F172A" />
        </Pressable>
        <View className="ml-4">
          <Text className="text-3xl font-bold tracking-tight text-text">Google Calendar Preview</Text>
          <Text className="text-sm leading-6 text-muted">A demo view representing your Google Calendar events (mocked locally).</Text>
        </View>
      </View>

      <SectionHeader title="Agenda" />

      {events.length === 0 ? (
        <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-600">No calendar events yet.</Text>
        </View>
      ) : (
        events.map((e) => (
          <View key={e.id} className="mb-4 rounded-[20px] bg-white p-4 shadow-soft">
            <Text className="font-bold text-text">{e.title}</Text>
            <Text className="text-sm text-slate-600">{new Date(e.date).toDateString()} • {e.time}</Text>
            <Text className="text-sm text-slate-500">Duration: {e.duration} mins</Text>
            {e.location ? <Text className="text-sm text-slate-500">Location: {e.location}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

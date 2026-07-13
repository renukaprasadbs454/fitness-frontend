import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { appointmentDays, appointmentSchedule } from "@/mocks/appointmentSchedule";

export function AppointmentsScreen() {
  const [selectedDay, setSelectedDay] = useState<(typeof appointmentDays)[number]["key"]>("wed");
  const selectedSchedule = useMemo(() => appointmentSchedule[selectedDay], [selectedDay]);
  const selectedDayMeta = appointmentDays.find((item) => item.key === selectedDay) ?? appointmentDays[2];

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Appointments</Text>
      <Text className="mb-6 text-sm leading-6 text-muted">A modern coaching schedule view with upcoming sessions, coach context, and strong visual hierarchy.</Text>
      <View className="mb-6 rounded-[32px] bg-white p-5 shadow-card shadow-slate-900/5">
        <Text className="mb-4 text-lg font-bold text-text">June Schedule</Text>
        <View className="mb-4 flex-row justify-between">
          {appointmentDays.map((day) => (
            <Text key={`${day.key}-weekday`} className="w-[13%] text-center text-xs font-semibold uppercase tracking-[1px] text-slate-400">{day.weekday}</Text>
          ))}
        </View>
        <View className="flex-row flex-wrap justify-between">
          {appointmentDays.map((day) => {
            const isSelected = day.key === selectedDay;

            return (
              <Pressable
                key={day.key}
                onPress={() => setSelectedDay(day.key)}
                style={({ pressed }) => ({
                  transform: [{ scale: pressed ? 0.96 : 1 }]
                })}
                className={`mb-3 h-12 w-[13%] items-center justify-center rounded-2xl ${isSelected ? "bg-primary" : "bg-slate-100"}`}
              >
                <Text className={`font-semibold ${isSelected ? "text-white" : "text-slate-700"}`}>{day.day}</Text>
              </Pressable>
            );
          })}
        </View>
        <View className="rounded-[24px] bg-slate-50 px-4 py-4">
          <Text className="text-sm font-semibold uppercase tracking-[1px] text-slate-500">{selectedDayMeta.title}</Text>
          <Text className="mt-2 text-sm leading-6 text-slate-700">{selectedSchedule.coachNote}</Text>
        </View>
      </View>

      <SectionHeader title="Upcoming Sessions" />
      {selectedSchedule.upcoming.length > 0 ? (
        selectedSchedule.upcoming.map((item) => (
          <AppointmentCard key={item.id} title={item.title} coach={item.coach} date={item.date} status={item.status} />
        ))
      ) : (
        <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-600">No upcoming sessions scheduled for this day.</Text>
        </View>
      )}

      <SectionHeader title="Past Sessions" />
      {selectedSchedule.past.length > 0 ? (
        selectedSchedule.past.map((item) => (
          <AppointmentCard key={item.id} title={item.title} coach={item.coach} date={item.date} status={item.status} />
        ))
      ) : (
        <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-600">No completed sessions to show for this day yet.</Text>
        </View>
      )}

      <View className="my-4 rounded-[30px] bg-white p-5 shadow-soft shadow-slate-900/5">
        <Text className="text-lg font-bold text-text">Coach Information</Text>
        <Text className="mt-2 text-sm leading-6 text-muted">Rahul Sharma is available for strength, fat loss, and nutrition coaching. Response time: under 10 minutes. Selected day: {selectedDayMeta.title}.</Text>
      </View>
      <PrimaryButton title="Book Session" />
    </ScrollView>
  );
}

import { useMemo, useState, useCallback } from "react";
import { Pressable, ScrollView, Text, View, Alert } from "react-native";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { appointmentDays, appointmentSchedule } from "@/mocks/appointmentSchedule";
import { appointmentService, Appointment } from "@/services/appointment.service";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

export function AppointmentsScreen() {
  const [selectedDay, setSelectedDay] = useState<(typeof appointmentDays)[number]["key"]>("wed");
  const selectedSchedule = useMemo(() => appointmentSchedule[selectedDay], [selectedDay]);
  const selectedDayMeta = appointmentDays.find((item) => item.key === selectedDay) ?? appointmentDays[2];
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const navigation = useNavigation();

  const loadAppointments = useCallback(async () => {
    const appts = await appointmentService.getAppointments();
    setAppointments(appts);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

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
      {appointments.length === 0 && selectedSchedule.upcoming.length === 0 && selectedSchedule.past.length === 0 ? (
        <View className="mb-6 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5 items-center">
          <Text className="mb-4 text-sm text-slate-700">No sessions booked yet</Text>
          <PrimaryButton title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
        </View>
      ) : appointments.length > 0 || selectedSchedule.upcoming.length > 0 ? (
        <>
          {appointments.map((item) => (
            <AppointmentCard
              key={item.id}
              title={item.sessionType}
              coach={item.coach}
              sessionType={item.sessionType}
              date={new Date(item.date).toDateString()}
              time={item.time}
              duration={item.duration}
              status={item.status}
              synced={!!item.calendarEventId}
              onReschedule={async () => {
                // Simple reschedule: move by +1 day
                const newDate = new Date(item.date);
                newDate.setDate(newDate.getDate() + 1);
                await appointmentService.updateAppointment(item.id, { date: newDate.toISOString(), time: item.time });
                loadAppointments();
              }}
              onCancel={async () => {
                Alert.alert("Cancel Session", "Are you sure you want to cancel this session?", [
                  { text: "No", style: "cancel" },
                  {
                    text: "Yes",
                    onPress: async () => {
                      await appointmentService.deleteAppointment(item.id);
                      loadAppointments();
                    }
                  }
                ]);
              }}
            />
          ))}

          {selectedSchedule.upcoming.map((item) => (
            <AppointmentCard key={item.id} title={item.title} coach={item.coach} date={item.date} status={item.status} />
          ))}
        </>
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
      <View className="space-y-3">
        <PrimaryButton title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
        <PrimaryButton title="Google Calendar Preview" onPress={() => navigation.navigate?.("GoogleCalendarPreview" as never)} />
      </View>
    </ScrollView>
  );
}

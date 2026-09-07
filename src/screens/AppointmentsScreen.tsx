import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, SectionList, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  getAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  type Appointment
} from "@/services/appointment.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigation = useNavigation();

  const loadAppointments = useCallback(async () => {
    try {
      const { items } = await getAppointments();
      setAppointments(items);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

  const handleReschedule = async (appointment: Appointment) => {
    const newDate = new Date(appointment.scheduledAt);
    newDate.setDate(newDate.getDate() + 1);

    try {
      await rescheduleAppointment(appointment.id, { scheduledAt: newDate.toISOString() });
      loadAppointments();
    } catch (error) {
      Alert.alert("Reschedule failed", getAuthErrorMessage(error, "Unable to reschedule this session."));
    }
  };

  const handleCancel = (appointment: Appointment) => {
    Alert.alert("Cancel Session", "Are you sure you want to cancel this session?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes",
        onPress: async () => {
          try {
            await updateAppointmentStatus(appointment.id, "CANCELLED");
            loadAppointments();
          } catch (error) {
            Alert.alert("Cancel failed", getAuthErrorMessage(error, "Unable to cancel this session."));
          }
        }
      }
    ]);
  };

  const now = Date.now();
  const upcoming = appointments.filter((a) => new Date(a.scheduledAt).getTime() >= now && a.status !== "CANCELLED" && a.status !== "COMPLETED");
  const past = appointments.filter((a) => !upcoming.includes(a));

  const sections = [
    { title: "Upcoming Sessions", key: "upcoming" as const, data: upcoming },
    { title: "Past Sessions", key: "past" as const, data: past }
  ];

  return (
    <SectionList
      className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
      contentContainerClassName="px-5 pb-32 pt-5"
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      windowSize={7}
      removeClippedSubviews
      ListHeaderComponent={
        <>
          <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Appointments</Text>
          <Text className="mb-6 text-sm leading-6 text-muted">Your coaching schedule — upcoming sessions and history.</Text>
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
        </>
      }
      renderSectionHeader={({ section }) => (
        <Text className="mb-4 mt-2 text-[22px] font-bold tracking-tight text-slate-950">{section.title}</Text>
      )}
      renderSectionFooter={({ section }) => {
        if (isLoading || section.data.length > 0) return null;

        if (section.key === "upcoming") {
          return (
            <View className="mb-6 items-center rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
              <Text className="mb-4 text-sm text-slate-700">No sessions booked yet</Text>
              <PrimaryButton title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
            </View>
          );
        }

        return (
          <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-600">No completed sessions yet.</Text>
          </View>
        );
      }}
      renderItem={({ item, section }) => (
        <AppointmentCard
          title={item.title}
          coach={item.coach.user.fullName}
          date={new Date(item.scheduledAt).toDateString()}
          time={formatTime(item.scheduledAt)}
          duration={item.durationMinutes}
          status={item.status}
          onReschedule={section.key === "upcoming" ? () => handleReschedule(item) : undefined}
          onCancel={section.key === "upcoming" ? () => handleCancel(item) : undefined}
        />
      )}
      ListFooterComponent={
        <View className="space-y-3 mt-4">
          <PrimaryButton title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
          <PrimaryButton title="Calendar Preview" onPress={() => navigation.navigate?.("GoogleCalendarPreview" as never)} />
        </View>
      }
    />
  );
}


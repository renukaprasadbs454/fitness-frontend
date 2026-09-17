import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, SectionList, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import MaterialCommunityIcons from "@/components/Icon";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  getAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  type Appointment
} from "@/services/appointment.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import {
  connectGoogleCalendar,
  getGoogleCalendarErrorMessage,
  getGoogleCalendarStatus,
  type GoogleCalendarStatus
} from "@/services/googleCalendar.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleMessage, setGoogleMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const navigation = useNavigation();

  const loadAppointments = useCallback(async () => {
    try {
      const { items } = await getAppointments();
      setAppointments(items);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadGoogleStatus = useCallback(async () => {
    try {
      setGoogleStatus(await getGoogleCalendarStatus());
    } catch {
      // Google Calendar is optional — a status failure must never stop appointments
      // from rendering, so the connect button simply stays available.
      setGoogleStatus(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
      loadGoogleStatus();
    }, [loadAppointments, loadGoogleStatus])
  );

  const handleConnectGoogleCalendar = async () => {
    setIsConnectingGoogle(true);
    setGoogleMessage(null);

    try {
      const result = await connectGoogleCalendar();

      if (result.status === "connected") {
        await loadGoogleStatus();
        setGoogleMessage({ tone: "info", text: "Google Calendar connected." });
      } else if (result.status === "denied") {
        setGoogleMessage({ tone: "info", text: "Google Calendar wasn't connected because access wasn't granted." });
      }
      // "cancelled": the user backed out of Google's screen — nothing to report.
    } catch (error) {
      setGoogleMessage({
        tone: "error",
        text: getGoogleCalendarErrorMessage(error, "Couldn't connect Google Calendar. Please try again.")
      });
    } finally {
      setIsConnectingGoogle(false);
    }
  };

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
          {googleStatus?.connected ? (
            <View className="flex-row items-center justify-center rounded-[28px] border border-emerald-200 bg-emerald-50 px-6 py-4">
              <MaterialCommunityIcons name="check-circle-outline" size={18} color="#047857" />
              <Text className="ml-2 text-base font-semibold text-emerald-700">Google Calendar connected</Text>
            </View>
          ) : (
            <PrimaryButton
              title={isConnectingGoogle ? "Connecting Google Calendar..." : "Connect Google Calendar"}
              icon="calendar-plus"
              loading={isConnectingGoogle}
              onPress={handleConnectGoogleCalendar}
            />
          )}
          {googleMessage ? (
            <Text className={`px-2 text-center text-sm ${googleMessage.tone === "error" ? "text-red-600" : "text-slate-600"}`}>
              {googleMessage.text}
            </Text>
          ) : null}
        </View>
      }
    />
  );
}


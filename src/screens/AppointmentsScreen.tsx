import { useCallback, useState } from "react";
import { ActivityIndicator, Modal, Pressable, SectionList, Text, TextInput, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  deleteAppointment,
  getAppointments,
  rescheduleAppointment,
  updateAppointmentDetails,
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
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleMessage, setGoogleMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const navigation = useNavigation();
  const role = useAppStore((state) => state.authUser?.role ?? "USER");
  const isCoach = role === "COACH";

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
      notify("Reschedule failed", getAuthErrorMessage(error, "Unable to reschedule this session."));
    }
  };

  const handleCancel = (appointment: Appointment) => {
    confirmAction(
      "Cancel Session",
      "Are you sure you want to cancel this session?",
      async () => {
        try {
          await updateAppointmentStatus(appointment.id, "CANCELLED");
          loadAppointments();
        } catch (error) {
          notify("Cancel failed", getAuthErrorMessage(error, "Unable to cancel this session."));
        }
      },
      "Yes, Cancel"
    );
  };

  const handleDelete = (appointment: Appointment) => {
    confirmAction(
      "Delete Session",
      "This will permanently remove this session from your history. This cannot be undone.",
      async () => {
        try {
          await deleteAppointment(appointment.id);
          loadAppointments();
        } catch (error) {
          notify("Delete failed", getAuthErrorMessage(error, "Unable to delete this session."));
        }
      },
      "Yes, Delete"
    );
  };

  const openModify = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setEditTitle(appointment.title);
    setEditNotes(appointment.notes ?? "");
  };

  const closeModify = () => {
    setEditingAppointment(null);
    setEditTitle("");
    setEditNotes("");
  };

  const handleSaveModify = async () => {
    if (!editingAppointment) return;
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      notify("Title required", "Please enter a title for this session.");
      return;
    }

    setIsSavingEdit(true);
    try {
      await updateAppointmentDetails(editingAppointment.id, { title: trimmedTitle, notes: editNotes.trim() });
      closeModify();
      loadAppointments();
    } catch (error) {
      notify("Update failed", getAuthErrorMessage(error, "Unable to update this session."));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const now = Date.now();
  const upcoming = appointments.filter((a) => new Date(a.scheduledAt).getTime() >= now && a.status !== "CANCELLED" && a.status !== "COMPLETED");
  const past = appointments.filter((a) => !upcoming.includes(a));

  const sections = [
    { title: "Upcoming Sessions", key: "upcoming" as const, data: upcoming },
    { title: "Past Sessions", key: "past" as const, data: past }
  ];

  return (
    <>
    <SectionList
      className={`flex-1 bg-background tablet:w-full tablet:max-w-3xl tablet:self-center ${WEB_CONTAINED_2XL}`}
      contentContainerClassName="px-5 pb-32 pt-6 tablet:px-10 tablet:pt-10"
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      windowSize={7}
      removeClippedSubviews
      ListHeaderComponent={
        <>
          <Text className="mb-2 text-3xl font-bold tracking-tight text-text">Appointments</Text>
          <Text className="mb-8 text-sm leading-6 text-muted">
            {isCoach ? "Your client sessions — upcoming and history." : "Your coaching schedule — upcoming sessions and history."}
          </Text>
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
        </>
      }
      renderSectionHeader={({ section }) => {
        if (isLoading || section.data.length === 0) return null;
        return (
          <View className="mb-5 mt-3 flex-row items-center">
            <Text className="text-[22px] font-bold tracking-tight text-slate-950">{section.title}</Text>
            <View className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5">
              <Text className="text-xs font-semibold text-slate-500">{section.data.length}</Text>
            </View>
          </View>
        );
      }}
      renderSectionFooter={({ section }) => {
        if (isLoading || section.data.length > 0) return null;

        if (section.key === "upcoming") {
          return (
            <View className="mb-6 items-center rounded-[28px] border border-dashed border-border bg-white p-6 shadow-soft shadow-slate-900/5">
              <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                <MaterialCommunityIcons name="calendar-blank-outline" size={26} color="#2563EB" />
              </View>
              <Text className="mb-1 text-base font-bold text-text">No upcoming sessions</Text>
              <Text className="mb-4 text-center text-sm text-muted">
                {isCoach ? "Sessions booked by your clients will show up here." : "Book a session with a coach to get started."}
              </Text>
              {isCoach ? null : (
                <PrimaryButton icon="calendar-plus" title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
              )}
            </View>
          );
        }

        return (
          <View className="mb-4 items-center rounded-[28px] border border-dashed border-border bg-white p-6 shadow-soft shadow-slate-900/5">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-slate-100">
              <MaterialCommunityIcons name="history" size={26} color="#64748B" />
            </View>
            <Text className="text-sm text-slate-600">No past sessions yet.</Text>
          </View>
        );
      }}
      renderItem={({ item, section }) => (
        <AppointmentCard
          title={item.title}
          coach={isCoach ? item.user.fullName : item.coach.user.fullName}
          date={new Date(item.scheduledAt).toDateString()}
          time={formatTime(item.scheduledAt)}
          duration={item.durationMinutes}
          status={item.status}
          onReschedule={section.key === "upcoming" ? () => handleReschedule(item) : undefined}
          onCancel={section.key === "upcoming" ? () => handleCancel(item) : undefined}
          onModify={section.key === "past" ? () => openModify(item) : undefined}
          onDelete={section.key === "past" ? () => handleDelete(item) : undefined}
        />
      )}
      ListFooterComponent={
        <>
          {isCoach ? (
            <View className="mt-6 gap-3">
              <PrimaryButton
                icon="calendar-sync-outline"
                title="Calendar Preview"
                onPress={() => navigation.navigate?.("GoogleCalendarPreview" as never)}
              />
            </View>
          ) : (
            <View className="mt-6 gap-3">
              <PrimaryButton icon="calendar-plus" title="Book Session" onPress={() => navigation.navigate?.("Booking" as never)} />
              <PrimaryButton
                icon="calendar-sync-outline"
                title="Calendar Preview"
                onPress={() => navigation.navigate?.("GoogleCalendarPreview" as never)}
              />
            </View>
          )}
          {googleStatus?.connected ? (
            <View className="mt-3 flex-row items-center justify-center rounded-[28px] border border-emerald-200 bg-emerald-50 px-6 py-4">
              <MaterialCommunityIcons name="check-circle-outline" size={18} color="#047857" />
              <Text className="ml-2 text-base font-semibold text-emerald-700">Google Calendar connected</Text>
            </View>
          ) : (
            <View className="mt-3">
              <PrimaryButton
                title={isConnectingGoogle ? "Connecting Google Calendar..." : "Connect Google Calendar"}
                icon="calendar-plus"
                loading={isConnectingGoogle}
                onPress={handleConnectGoogleCalendar}
              />
            </View>
          )}
          {googleMessage ? (
            <Text className={`mt-2 px-2 text-center text-sm ${googleMessage.tone === "error" ? "text-red-600" : "text-slate-600"}`}>
              {googleMessage.text}
            </Text>
          ) : null}
        </>
      }
    />

    <Modal visible={!!editingAppointment} transparent animationType="slide" onRequestClose={closeModify}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={closeModify}>
        <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
          <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />

          <Text className="text-2xl font-bold tracking-tight text-text">Modify Session</Text>
          <Text className="mt-1 text-sm text-muted">Update the title or notes for this past session.</Text>

          <Text className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Title</Text>
          <TextInput
            value={editTitle}
            onChangeText={setEditTitle}
            placeholder="Session title"
            className="rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-text"
          />

          <Text className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Notes</Text>
          <TextInput
            value={editNotes}
            onChangeText={setEditNotes}
            placeholder="Add notes"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="min-h-[100px] rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-text"
          />

          <View className="mt-6">
            <PrimaryButton title="Save Changes" onPress={handleSaveModify} loading={isSavingEdit} />
          </View>

          <Pressable onPress={closeModify} className="mt-3 items-center py-3">
            <Text className="text-sm font-semibold text-muted">Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

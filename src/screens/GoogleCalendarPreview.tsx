import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SectionHeader } from "@/components/SectionHeader";
import { PrimaryButton } from "@/components/PrimaryButton";
import { getUpcoming, type UpcomingCalendarItem } from "@/services/calendar.service";
import { rescheduleAppointment, updateAppointmentDetails, updateAppointmentStatus } from "@/services/appointment.service";
import { cancelScheduledWorkout, updateScheduledWorkoutStatus } from "@/services/workout.service";
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  getGoogleCalendarErrorMessage,
  getGoogleCalendarStatus,
  type GoogleCalendarStatus
} from "@/services/googleCalendar.service";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";
import { useAppStore } from "@/store/appStore";

type Nav = NativeStackNavigationProp<RootStackParamList, "GoogleCalendarPreview">;

function formatScheduledAt(event: UpcomingCalendarItem) {
  // All-day Google events arrive as a bare "YYYY-MM-DD"; parse as a local date so the
  // day doesn't shift with the timezone, and don't show a meaningless midnight time.
  if (event.type === "GOOGLE_EVENT" && /^\d{4}-\d{2}-\d{2}$/.test(event.scheduledAt)) {
    const [year, month, day] = event.scheduledAt.split("-").map(Number);
    return `${new Date(year, month - 1, day).toDateString()} · All day`;
  }

  return new Date(event.scheduledAt).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function GoogleCalendarPreview() {
  const [events, setEvents] = useState<UpcomingCalendarItem[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const isCoach = useAppStore((state) => state.authUser?.role === "COACH");
  const [editingItem, setEditingItem] = useState<UpcomingCalendarItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isGoogleStatusLoading, setIsGoogleStatusLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const navigation = useNavigation<Nav>();

  // Only the person's real schedule is shown — an empty agenda says so instead of inventing events.
  const loadEvents = useCallback(() => {
    setEventsError(null);
    getUpcoming()
      .then(setEvents)
      .catch(() => setEventsError("Couldn't load your schedule. Please try again."))
      .finally(() => setIsLoadingEvents(false));
  }, []);

  const loadGoogleStatus = useCallback(async () => {
    try {
      setGoogleStatus(await getGoogleCalendarStatus());
    } catch (error) {
      // Google Calendar is optional — the FitNerve agenda below must keep working.
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't check your Google Calendar connection."));
    } finally {
      setIsGoogleStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    loadGoogleStatus();
  }, [loadEvents, loadGoogleStatus]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setGoogleError(null);
    setGoogleNotice(null);

    try {
      const result = await connectGoogleCalendar();

      if (result.status === "connected") {
        await loadGoogleStatus();
        loadEvents();
      } else if (result.status === "denied") {
        setGoogleNotice("Google Calendar wasn't connected because access wasn't granted.");
      }
      // "cancelled": the user backed out of Google's screen — nothing to report.
    } catch (error) {
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't connect Google Calendar. Please try again."));
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    setGoogleError(null);
    setGoogleNotice(null);

    try {
      await disconnectGoogleCalendar();
      setGoogleStatus({ connected: false });
      loadEvents();
    } catch (error) {
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't disconnect Google Calendar. Please try again."));
    } finally {
      setIsDisconnecting(false);
    }
  };

  const isGoogleConnected = googleStatus?.connected === true;

  const removeLocally = (id: string) => {
    setEvents((current) => current.filter((entry) => entry.id !== id));
  };

  const handleDelete = (item: UpcomingCalendarItem) => {
    const isWorkout = item.type === "WORKOUT";
    confirmAction(
      isWorkout ? "Remove this workout?" : "Cancel this appointment?",
      `This removes "${item.title}" from your upcoming schedule.`,
      async () => {
        try {
          if (isWorkout) {
            await cancelScheduledWorkout(item.id);
          } else {
            await updateAppointmentStatus(item.id, "CANCELLED");
          }
          removeLocally(item.id);
        } catch {
          notify("Unable to remove this item", "Please try again.");
        }
      },
      isWorkout ? "Remove" : "Cancel Appointment"
    );
  };

  const handleMarkStatus = async (item: UpcomingCalendarItem, status: "COMPLETED" | "SKIPPED") => {
    setIsSaving(true);
    try {
      await updateScheduledWorkoutStatus(item.id, status);
      removeLocally(item.id);
      setEditingItem(null);
    } catch {
      notify("Unable to update workout", "Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const openEdit = (item: UpcomingCalendarItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditDuration(item.durationMinutes != null ? String(item.durationMinutes) : "");
  };

  const handleSaveTitle = async () => {
    if (!editingItem) return;
    const title = editTitle.trim();
    if (!title) return;

    const duration = Number(editDuration);
    if (!Number.isInteger(duration) || duration <= 0 || duration > 240) {
      notify("Invalid duration", "Enter a duration between 1 and 240 minutes.");
      return;
    }

    setIsSaving(true);
    try {
      if (title !== editingItem.title) {
        await updateAppointmentDetails(editingItem.id, { title });
      }
      if (duration !== editingItem.durationMinutes) {
        await rescheduleAppointment(editingItem.id, { scheduledAt: editingItem.scheduledAt, durationMinutes: duration });
      }
      setEvents((current) =>
        current.map((entry) => (entry.id === editingItem.id ? { ...entry, title, durationMinutes: duration } : entry))
      );
      setEditingItem(null);
    } catch {
      notify("Unable to save changes", "Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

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

      <View className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
        <View className="flex-row items-center">
          <MaterialCommunityIcons name="calendar-sync-outline" size={20} color="#2563EB" />
          <Text className="ml-2 flex-1 text-lg font-bold text-text">Google Calendar</Text>
          {isGoogleStatusLoading ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : isGoogleConnected ? (
            <Text className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Connected</Text>
          ) : null}
        </View>

        <Text className="mt-2 text-sm leading-5 text-muted">
          {isGoogleConnected
            ? `Google Calendar connected${
                googleStatus?.connectedAt ? ` on ${new Date(googleStatus.connectedAt).toLocaleDateString()}` : ""
              }. Your Google events show up in the agenda below.`
            : "See your Google Calendar events alongside your FitNerve schedule."}
        </Text>

        {googleError ? <Text className="mt-2 text-sm text-red-600">{googleError}</Text> : null}
        {googleNotice ? <Text className="mt-2 text-sm text-slate-600">{googleNotice}</Text> : null}

        {isGoogleStatusLoading ? null : isGoogleConnected ? (
          <Pressable
            onPress={handleDisconnect}
            disabled={isDisconnecting}
            className="mt-4 items-center rounded-lg bg-red-50 px-3 py-3"
            style={{ opacity: isDisconnecting ? 0.7 : 1 }}
          >
            <Text className="text-sm font-semibold text-red-600">
              {isDisconnecting ? "Disconnecting Google Calendar..." : "Disconnect Google Calendar"}
            </Text>
          </Pressable>
        ) : (
          <View className="mt-4">
            <PrimaryButton
              title={isConnecting ? "Connecting Google Calendar..." : "Connect Google Calendar"}
              onPress={handleConnect}
              disabled={isConnecting}
            />
          </View>
        )}
      </View>

      <SectionHeader title="Agenda" />

      {isLoadingEvents ? (
        <ActivityIndicator color="#2563EB" />
      ) : eventsError ? (
        <View className="mb-4 rounded-[28px] border border-red-100 bg-red-50 p-5">
          <Text className="text-sm text-red-700">{eventsError}</Text>
          <Pressable onPress={loadEvents} className="mt-3 self-start rounded-full bg-white px-4 py-2" accessibilityRole="button">
            <Text className="text-sm font-semibold text-red-700">Try again</Text>
          </Pressable>
        </View>
      ) : events.length === 0 ? (
        <View className="mb-4 items-center rounded-[28px] border border-dashed border-border bg-white p-6 shadow-soft shadow-slate-900/5">
          <MaterialCommunityIcons name="calendar-blank-outline" size={26} color="#2563EB" />
          <Text className="mb-1 mt-3 text-base font-bold text-text">Nothing scheduled yet</Text>
          <Text className="mb-4 text-center text-sm text-muted">
            {isCoach ? "Sessions you schedule, or that clients book, will appear here." : "Book a session or schedule a workout and it will appear here."}
          </Text>
          <PrimaryButton
            icon="calendar-plus"
            title={isCoach ? "Schedule Session" : "Book Session"}
            onPress={() => (isCoach ? navigation.navigate("ScheduleSession") : navigation.navigate("Packages"))}
          />
        </View>
      ) : (
        events.map((e) => (
          <View key={e.id} className="mb-4 rounded-[20px] bg-white p-4 shadow-soft">
            <View className="flex-row items-start justify-between">
              <View className="mb-1 flex-1 flex-row items-center pr-2">
                <MaterialCommunityIcons
                  name={e.type === "GOOGLE_EVENT" ? "calendar-sync-outline" : e.type === "WORKOUT" ? "dumbbell" : "calendar-account"}
                  size={16}
                  color={e.type === "GOOGLE_EVENT" ? "#059669" : e.type === "WORKOUT" ? "#8B5CF6" : "#2563EB"}
                />
                <Text className="ml-2 flex-1 font-bold text-text">{e.title}</Text>
                {e.type === "GOOGLE_EVENT" ? (
                  <Text className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Google Calendar
                  </Text>
                ) : null}
              </View>
              {e.type === "GOOGLE_EVENT" ? null : (
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => openEdit(e)}
                    hitSlop={8}
                    className="h-8 w-8 items-center justify-center rounded-full bg-slate-50 border border-slate-200/60"
                  >
                    <MaterialCommunityIcons name="pencil-outline" size={14} color="#2563EB" />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDelete(e)}
                    hitSlop={8}
                    className="h-8 w-8 items-center justify-center rounded-full bg-slate-50 border border-slate-200/60"
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={14} color="#F97316" />
                  </Pressable>
                </View>
              )}
            </View>
            <Text className="text-sm text-slate-600">{formatScheduledAt(e)}</Text>
            {e.durationMinutes != null ? <Text className="text-sm text-slate-500">Duration: {e.durationMinutes} mins</Text> : null}
            {e.coach ? <Text className="text-sm text-slate-500">Coach: {e.coach}</Text> : null}
          </View>
        ))
      )}

      <Modal visible={!!editingItem} transparent animationType="slide" onRequestClose={() => setEditingItem(null)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setEditingItem(null)}>
          {editingItem ? (
            <Pressable onPress={(ev) => ev.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
              <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />

              {editingItem.type === "WORKOUT" ? (
                <>
                  <Text className="text-xl font-bold tracking-tight text-text">{editingItem.title}</Text>
                  <Text className="mb-4 mt-1 text-sm text-muted">What do you want to do with this workout?</Text>
                  <View className="mb-3">
                    <PrimaryButton title="Mark Completed" onPress={() => handleMarkStatus(editingItem, "COMPLETED")} loading={isSaving} />
                  </View>
                  <Pressable
                    onPress={() => handleMarkStatus(editingItem, "SKIPPED")}
                    disabled={isSaving}
                    className="mb-3 items-center rounded-[28px] border border-border bg-white py-4"
                  >
                    <Text className="text-base font-semibold text-slate-700">Mark Skipped</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text className="mb-4 text-sm text-muted">Edit this appointment's title and duration.</Text>
                  <TextInput
                    value={editTitle}
                    onChangeText={setEditTitle}
                    placeholder="Appointment title"
                    placeholderTextColor="#94A3B8"
                    className="mb-4 rounded-[24px] border border-border bg-white px-5 py-4 text-base text-slate-900"
                  />
                  <Text className="mb-2 text-sm font-semibold uppercase tracking-[1.2px] text-slate-500">Duration (minutes)</Text>
                  <TextInput
                    value={editDuration}
                    onChangeText={setEditDuration}
                    placeholder="e.g. 30"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    className="mb-4 rounded-[24px] border border-border bg-white px-5 py-4 text-base text-slate-900"
                  />
                  <View className="mb-3">
                    <PrimaryButton title="Save Changes" onPress={handleSaveTitle} loading={isSaving} />
                  </View>
                </>
              )}

              <Pressable onPress={() => setEditingItem(null)} className="items-center py-3">
                <Text className="text-sm font-semibold text-muted">Cancel</Text>
              </Pressable>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

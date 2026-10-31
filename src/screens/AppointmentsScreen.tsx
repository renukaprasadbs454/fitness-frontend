import { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Modal, Pressable, RefreshControl, ScrollView, SectionList, Text, TextInput, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SessionDateTimePicker, combineDateTime, startOfDay, toHHMM } from "@/components/SessionDateTimePicker";
import {
  deleteAppointment,
  generateMeetingLink,
  getAppointments,
  getMeetingStatus,
  setMeetingLink,
  rescheduleAppointment,
  updateAppointmentDetails,
  updateAppointmentStatus,
  type Appointment
} from "@/services/appointment.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { createRoom } from "@/services/chat.service";
import { getCoachAvailability, type CoachAvailabilitySlot } from "@/services/coach.service";
import {
  connectGoogleCalendar,
  getGoogleCalendarErrorMessage,
  getGoogleCalendarStatus,
  type GoogleCalendarStatus
} from "@/services/googleCalendar.service";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL, useResponsive } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

const startsAt = (appointment: Appointment) => new Date(appointment.scheduledAt).getTime();
const endsAt = (appointment: Appointment) => startsAt(appointment) + appointment.durationMinutes * 60000;

// A session whose time has passed can't still be "Pending" or "Confirmed":
// never-confirmed requests are Expired, confirmed-but-not-completed ones Missed.
function pastStatus(status: string) {
  if (status === "PENDING") return "EXPIRED";
  if (status === "CONFIRMED") return "MISSED";
  return status;
}

export function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleMessage, setGoogleMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [linkTarget, setLinkTarget] = useState<Appointment | null>(null);
  const [linkInput, setLinkInput] = useState("");
  const [linkError, setLinkError] = useState<string>();
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [canGenerateMeet, setCanGenerateMeet] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | undefined>();
  const [rescheduleTime, setRescheduleTime] = useState<string | undefined>();
  const [rescheduleAvailability, setRescheduleAvailability] = useState<CoachAvailabilitySlot[]>([]);
  const [rescheduleError, setRescheduleError] = useState<string>();
  const [isRescheduling, setIsRescheduling] = useState(false);
  const navigation = useNavigation();
  // Wide screens (tablet / web) show cards side by side instead of one phone-width column.
  const { width } = useResponsive();
  const columns = width >= 1280 ? 3 : width >= 700 ? 2 : 1;
  const role = useAppStore((state) => state.authUser?.role ?? "USER");
  const isCoach = role === "COACH";

  const loadAppointments = useCallback(async () => {
    try {
      const { items } = await getAppointments({ asCoach: isCoach, limit: 100 });
      setAppointments(items);
    } catch (error) {
      notify("Couldn't load sessions", getAuthErrorMessage(error, "Please pull to refresh or try again."));
    } finally {
      setIsLoading(false);
    }
  }, [isCoach]);

  const loadGoogleStatus = useCallback(async () => {
    try {
      setGoogleStatus(await getGoogleCalendarStatus());
    } catch {
      // Google Calendar is optional — a status failure must never stop appointments
      // from rendering, so the connect button simply stays available.
      setGoogleStatus(null);
    }
  }, []);

  const refreshAppointments = useCallback(async () => {
    setIsRefreshing(true);
    try { await loadAppointments(); await loadGoogleStatus(); } finally { setIsRefreshing(false); }
  }, [loadAppointments, loadGoogleStatus]);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
      loadGoogleStatus();
      if (isCoach) {
        getMeetingStatus()
          .then((status) => setCanGenerateMeet(status.googleMeetConnected))
          .catch(() => setCanGenerateMeet(false));
      }
    }, [loadAppointments, loadGoogleStatus, isCoach])
  );

  // Opens (creating it if needed) the chat with the other person on this session.
  const openChat = async (appointment: Appointment) => {
    try {
      const room = await createRoom(isCoach ? appointment.userId : appointment.coachId);
      // The Chat tab is a sibling of this screen; roomId tells it which conversation to open.
      (navigation as unknown as { navigate: (name: string, params: { roomId: string }) => void }).navigate("Chat", { roomId: room.id });
    } catch (error) {
      notify("Couldn't open the chat", getAuthErrorMessage(error, "Please try again in a moment."));
    }
  };

  const openMeeting = (url: string) => {
    Linking.openURL(url).catch(() => notify("Couldn't open the link", url));
  };

  const openLinkEditor = (appointment: Appointment) => {
    setLinkTarget(appointment);
    setLinkInput(appointment.meetingProvider === "MANUAL" ? appointment.meetingLink ?? "" : "");
    setLinkError(undefined);
  };

  const closeLinkEditor = () => setLinkTarget(null);

  const saveLink = async (value: string | null) => {
    if (!linkTarget) return;
    const trimmed = value?.trim() ?? null;
    if (trimmed !== null && !/^https:\/\//i.test(trimmed)) {
      setLinkError("Paste the full link, starting with https://");
      return;
    }
    setIsSavingLink(true);
    try {
      await setMeetingLink(linkTarget.id, trimmed);
      closeLinkEditor();
      loadAppointments();
    } catch (error) {
      setLinkError(getAuthErrorMessage(error, "Couldn't save the link."));
    } finally {
      setIsSavingLink(false);
    }
  };

  const generateLink = async () => {
    if (!linkTarget) return;
    setIsSavingLink(true);
    setLinkError(undefined);
    try {
      await generateMeetingLink(linkTarget.id);
      closeLinkEditor();
      loadAppointments();
    } catch (error) {
      setLinkError(getAuthErrorMessage(error, "Couldn't create a Google Meet link."));
    } finally {
      setIsSavingLink(false);
    }
  };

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

  const openReschedule = (appointment: Appointment) => {
    const start = new Date(appointment.scheduledAt);
    setRescheduleTarget(appointment);
    setRescheduleDate(startOfDay(start).getTime() >= startOfDay(new Date()).getTime() ? startOfDay(start) : undefined);
    setRescheduleTime(toHHMM(start));
    setRescheduleError(undefined);
    setRescheduleAvailability([]);
    // A client can only move a booking into the coach's open hours; a coach can pick any time.
    if (!isCoach) {
      getCoachAvailability(appointment.coachId)
        .then(setRescheduleAvailability)
        .catch(() => setRescheduleAvailability([]));
    }
  };

  const closeReschedule = () => setRescheduleTarget(null);

  const saveReschedule = async () => {
    if (!rescheduleTarget) return;
    if (!rescheduleDate || !rescheduleTime) {
      setRescheduleError("Pick a new date and start time.");
      return;
    }
    const next = combineDateTime(rescheduleDate, rescheduleTime);
    if (next.getTime() <= Date.now()) {
      setRescheduleError("That time has already passed. Pick a later start.");
      return;
    }
    if (next.getTime() === startsAt(rescheduleTarget)) {
      setRescheduleError("The session is already at that time. Pick a different slot.");
      return;
    }

    setIsRescheduling(true);
    setRescheduleError(undefined);
    try {
      await rescheduleAppointment(rescheduleTarget.id, { scheduledAt: next.toISOString() });
      closeReschedule();
      loadAppointments();
    } catch (error) {
      setRescheduleError(getAuthErrorMessage(error, "Couldn't reschedule this session."));
    } finally {
      setIsRescheduling(false);
    }
  };

  const handleConfirm = async (appointment: Appointment) => {
    try {
      await updateAppointmentStatus(appointment.id, "CONFIRMED");
      loadAppointments();
    } catch (error) {
      notify("Couldn't confirm", getAuthErrorMessage(error, "Unable to confirm this session."));
    }
  };

  const handleComplete = (appointment: Appointment) => {
    confirmAction(
      "Mark as completed",
      "This moves the session to your past sessions as completed.",
      async () => {
        try {
          await updateAppointmentStatus(appointment.id, "COMPLETED");
          loadAppointments();
        } catch (error) {
          notify("Couldn't update the session", getAuthErrorMessage(error, "Unable to mark this session as completed."));
        }
      },
      "Yes, completed"
    );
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
  // A session stays "upcoming" until it has finished, so its Join button works for people arriving a few minutes in.
  const upcoming = appointments
    .filter((a) => endsAt(a) >= now && a.status !== "CANCELLED" && a.status !== "COMPLETED")
    .sort((a, b) => startsAt(a) - startsAt(b));
  const past = appointments.filter((a) => !upcoming.includes(a)).sort((a, b) => startsAt(b) - startsAt(a));

  // SectionList has no columns, so each row of the list holds up to `columns` sessions.
  // A short list spreads across the full width (one session = one wide card) instead of leaving empty columns.
  const toRows = (items: Appointment[]) => {
    const perRow = Math.max(1, Math.min(columns, items.length));
    return Array.from({ length: Math.ceil(items.length / perRow) }, (_, i) => items.slice(i * perRow, (i + 1) * perRow));
  };

  const sections = [
    { title: "Upcoming Sessions", key: "upcoming" as const, count: upcoming.length, perRow: Math.max(1, Math.min(columns, upcoming.length)), data: toRows(upcoming) },
    { title: "Past Sessions", key: "past" as const, count: past.length, perRow: Math.max(1, Math.min(columns, past.length)), data: toRows(past) }
  ];

  return (
    <>
    <SectionList
      className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshAppointments} />}
      contentContainerClassName="px-5 pb-32 pt-6 tablet:px-10 tablet:pt-10"
      sections={sections}
      keyExtractor={(row) => row[0].id}
      stickySectionHeadersEnabled={false}
      windowSize={7}
      removeClippedSubviews
      ListHeaderComponent={
        <>
          <Text className="mb-2 text-3xl font-bold tracking-tight text-text">Appointments</Text>
          <Text className={`${isCoach ? "mb-5" : "mb-8"} text-sm leading-6 text-muted`}>
            {isCoach ? "Your client sessions — upcoming and history." : "Your coaching schedule — upcoming sessions and history."}
          </Text>
          {isCoach ? (
            <View className="mb-8">
              <PrimaryButton icon="calendar-plus" title="Schedule Session" onPress={() => navigation.navigate?.("ScheduleSession" as never)} />
            </View>
          ) : null}
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
        </>
      }
      renderSectionHeader={({ section }) => {
        if (isLoading || section.count === 0) return null;
        return (
          <View className="mb-5 mt-3 flex-row items-center">
            <Text className="text-[22px] font-bold tracking-tight text-slate-950">{section.title}</Text>
            <View className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5">
              <Text className="text-xs font-semibold text-slate-500">{section.count}</Text>
            </View>
          </View>
        );
      }}
      renderSectionFooter={({ section }) => {
        if (isLoading || section.count > 0) return null;

        if (section.key === "upcoming") {
          return (
            <View className="mb-6 items-center rounded-[28px] border border-dashed border-border bg-white p-6 shadow-soft shadow-slate-900/5">
              <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                <MaterialCommunityIcons name="calendar-blank-outline" size={26} color="#2563EB" />
              </View>
              <Text className="mb-1 text-base font-bold text-text">No upcoming sessions</Text>
              <Text className="mb-4 text-center text-sm text-muted">
                {isCoach ? "Sessions your clients book, or ones you schedule for them, show up here." : "Book a session with a coach to get started."}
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
      renderItem={({ item: row, section }) => (
        <View className="flex-row">
          {Array.from({ length: section.perRow }, (_, column) => {
            const item = row[column];
            return (
              <View key={item?.id ?? `empty-${column}`} className={`flex-1 ${column < section.perRow - 1 ? "mr-5" : ""}`}>
                {item ? (
        <AppointmentCard
          title={item.title}
          coach={isCoach ? item.user.fullName : item.coach.user.fullName}
          date={new Date(item.scheduledAt).toDateString()}
          time={formatTime(item.scheduledAt)}
          duration={item.durationMinutes}
          status={section.key === "past" ? pastStatus(item.status) : item.status}
          meetingLink={item.meetingLink}
          onChat={() => openChat(item)}
          onJoin={section.key === "upcoming" && item.meetingLink ? () => openMeeting(item.meetingLink as string) : undefined}
          awaitingLink={!isCoach && section.key === "upcoming"}
          onManageLink={isCoach && section.key === "upcoming" ? () => openLinkEditor(item) : undefined}
          onConfirm={isCoach && item.status === "PENDING" && section.key === "upcoming" ? () => handleConfirm(item) : undefined}
          onComplete={isCoach && item.status === "CONFIRMED" && startsAt(item) <= now ? () => handleComplete(item) : undefined}
          onReschedule={section.key === "upcoming" ? () => openReschedule(item) : undefined}
          onCancel={section.key === "upcoming" ? () => handleCancel(item) : undefined}
          onModify={section.key === "past" ? () => openModify(item) : undefined}
          onDelete={section.key === "past" ? () => handleDelete(item) : undefined}
        />
                ) : null}
              </View>
            );
          })}
        </View>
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

    <Modal visible={!!rescheduleTarget} transparent animationType="slide" onRequestClose={closeReschedule}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={closeReschedule}>
        <Pressable onPress={(e) => e.stopPropagation()} className="max-h-[90%] rounded-t-[32px] bg-white px-6 pb-8 pt-4">
          <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />
          <Text className="text-2xl font-bold tracking-tight text-text">Reschedule session</Text>
          {rescheduleTarget ? (
            <Text className="mt-1 text-sm leading-5 text-muted">
              {`${rescheduleTarget.title} · ${isCoach ? rescheduleTarget.user.fullName : rescheduleTarget.coach.user.fullName}\nNow: ${formatWhen(rescheduleTarget.scheduledAt)}`}
            </Text>
          ) : null}

          <ScrollView className="mt-5" keyboardShouldPersistTaps="handled">
            <SessionDateTimePicker
              date={rescheduleDate}
              time={rescheduleTime}
              onChangeDate={setRescheduleDate}
              onChangeTime={setRescheduleTime}
              availability={isCoach ? undefined : rescheduleAvailability}
              durationMinutes={rescheduleTarget?.durationMinutes}
            />
          </ScrollView>

          {rescheduleError ? <Text className="mt-2 text-sm text-red-600">{rescheduleError}</Text> : null}
          <View className="mt-4">
            <PrimaryButton title="Save new time" onPress={saveReschedule} loading={isRescheduling} />
          </View>
          <Pressable onPress={closeReschedule} className="mt-2 items-center py-3">
            <Text className="text-sm font-semibold text-muted">Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>

    <Modal visible={!!linkTarget} transparent animationType="slide" onRequestClose={closeLinkEditor}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={closeLinkEditor}>
        <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
          <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />
          <Text className="text-2xl font-bold tracking-tight text-text">Meeting link</Text>
          <Text className="mt-1 text-sm text-muted">{linkTarget ? `${linkTarget.title} · ${linkTarget.user.fullName}` : ""}</Text>

          {canGenerateMeet ? (
            <View className="mt-5">
              <PrimaryButton
                icon="video-outline"
                title={linkTarget?.meetingProvider === "GOOGLE_MEET" ? "Generate a new Google Meet link" : "Generate Google Meet link"}
                onPress={generateLink}
                loading={isSavingLink}
              />
              <Text className="mt-3 text-center text-xs text-muted">or paste any link (Zoom, Teams, Meet…)</Text>
            </View>
          ) : null}

          <TextInput
            value={linkInput}
            onChangeText={setLinkInput}
            placeholder="https://meet.google.com/abc-defg-hij"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            className="mt-4 rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-text"
          />
          {linkError ? <Text className="mt-2 text-sm text-red-600">{linkError}</Text> : null}

          <View className="mt-5">
            <PrimaryButton title="Save Link" onPress={() => saveLink(linkInput)} loading={isSavingLink} disabled={!linkInput.trim()} />
          </View>
          {linkTarget?.meetingLink ? (
            <Pressable onPress={() => saveLink(null)} className="mt-3 items-center py-2">
              <Text className="text-sm font-semibold text-red-600">Remove link</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={closeLinkEditor} className="mt-1 items-center py-3">
            <Text className="text-sm font-semibold text-muted">Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SessionDateTimePicker, combineDateTime, startOfDay } from "@/components/SessionDateTimePicker";
import {
  getMeetingStatus,
  getSchedulableClients,
  scheduleSessions,
  type Appointment,
  type ScheduleSessionsResult
} from "@/services/appointment.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { getCoaches, getMyCoachProfile, type Coach } from "@/services/coach.service";
import { searchUsersToAssign } from "@/services/workoutAssignment.service";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "ScheduleSession">;

type ClientOption = { id: string; fullName: string; detail: string };

const DURATIONS = [30, 45, 60, 90];
const MAX_REPEAT_WEEKS = 11;
const DEFAULT_TITLE = "1:1 coaching session";
const DEFAULT_TIME = "09:00";
const VISIBLE_CLIENTS = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function tomorrow() {
  const day = startOfDay(new Date());
  day.setDate(day.getDate() + 1);
  return day;
}

function formatWhen(value: string | Date) {
  return new Date(value).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function linkLabel(appointment: Appointment) {
  if (!appointment.meetingLink) return "No link yet";
  return appointment.meetingProvider === "GOOGLE_MEET" ? "Google Meet link ready" : "Your link added";
}

export function ScheduleSessionScreen() {
  const navigation = useNavigation<Nav>();

  // Client picker
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [isLoadingClients, setIsLoadingClients] = useState(true);
  const [search, setSearch] = useState("");
  const [searchHits, setSearchHits] = useState<ClientOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [canSearchEveryone, setCanSearchEveryone] = useState(false);
  const [selected, setSelected] = useState<ClientOption | null>(null);

  // Head coach only: whose calendar the session goes on ("" = their own).
  const [myCoachId, setMyCoachId] = useState<string>();
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [coachId, setCoachId] = useState<string>();

  // Session details
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [date, setDate] = useState<Date | undefined>(tomorrow);
  const [time, setTime] = useState<string | undefined>(DEFAULT_TIME);
  const [duration, setDuration] = useState(45);
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [meetingLink, setMeetingLink] = useState("");
  const [notes, setNotes] = useState("");
  const [canGenerateMeet, setCanGenerateMeet] = useState(false);

  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<{ client: string; data: ScheduleSessionsResult } | null>(null);

  // The coach's current clients (assigned to them, or booked with them), as the server defines them.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getSchedulableClients()
        .then(({ clients: list, canScheduleAnyone }) => {
          if (cancelled) return;
          setCanSearchEveryone(canScheduleAnyone);
          if (canScheduleAnyone) {
            Promise.all([getMyCoachProfile(), getCoaches({ limit: 100 })])
              .then(([me, list]) => {
                if (cancelled) return;
                setMyCoachId(me.id);
                setCoaches(list.items);
              })
              .catch(() => undefined);
          }
          setClients(
            list.map((client) => ({
              id: client.id,
              fullName: client.fullName,
              detail: client.assigned ? client.email : `${client.email} · booked with you`
            }))
          );
        })
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) setIsLoadingClients(false);
        });

      getMeetingStatus()
        .then((status) => {
          if (!cancelled) setCanGenerateMeet(status.googleMeetConnected);
        })
        .catch(() => undefined);

      return () => {
        cancelled = true;
      };
    }, [])
  );

  // The head coach can schedule with anyone, so their typing also searches every client.
  useEffect(() => {
    const text = search.trim();
    if (!canSearchEveryone || !text) {
      setSearchHits([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(() => {
      searchUsersToAssign(text)
        .then((users) => {
          if (!cancelled) setSearchHits(users.map((user) => ({ id: user.id, fullName: user.fullName, detail: user.email })));
        })
        .catch(() => {
          if (!cancelled) setSearchHits([]);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, canSearchEveryone]);

  const matches = useMemo(() => {
    const text = search.trim().toLowerCase();
    if (!text) return clients;
    const local = clients.filter((client) => `${client.fullName} ${client.detail}`.toLowerCase().includes(text));
    const seen = new Set(local.map((client) => client.id));
    return [...local, ...searchHits.filter((hit) => !seen.has(hit.id))];
  }, [clients, search, searchHits]);

  const firstStart = date && time ? combineDateTime(date, time) : undefined;
  const sessionCount = repeatWeeks + 1;
  const lastStart = firstStart ? new Date(firstStart.getTime() + repeatWeeks * WEEK_MS) : undefined;

  const trimmedLink = meetingLink.trim();
  const linkHint = trimmedLink
    ? repeatWeeks > 0
      ? `This same link is used for all ${sessionCount} sessions.`
      : "Your client will see this link on the session."
    : canGenerateMeet
      ? "Leave blank and a unique Google Meet link is created for each session."
      : "Paste a link (Meet, Zoom, Teams…), or leave blank and add one later from the session.";

  const resetForm = () => {
    setResult(null);
    setError(undefined);
    setTitle(DEFAULT_TITLE);
    setDate(tomorrow());
    setTime(DEFAULT_TIME);
    setDuration(45);
    setRepeatWeeks(0);
    setMeetingLink("");
    setNotes("");
  };

  const handleSchedule = async () => {
    setError(undefined);

    if (!selected) {
      setError("Pick the client this session is for.");
      return;
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Give the session a title.");
      return;
    }
    if (!firstStart) {
      setError("Pick a date and a start time.");
      return;
    }
    if (firstStart.getTime() <= Date.now()) {
      setError("That time has already passed. Pick a later start.");
      return;
    }
    if (trimmedLink && !/^https:\/\//i.test(trimmedLink)) {
      setError("Meeting links must start with https://");
      return;
    }

    setIsSaving(true);
    try {
      const data = await scheduleSessions({
        userId: selected.id,
        coachId: coachId && coachId !== myCoachId ? coachId : undefined,
        title: trimmedTitle,
        scheduledAt: firstStart.toISOString(),
        durationMinutes: duration,
        repeatWeeks: repeatWeeks || undefined,
        meetingLink: trimmedLink || undefined,
        notes: notes.trim() || undefined
      });

      if (data.created.length === 0) {
        const reasons = data.skipped.map((item) => `${formatWhen(item.scheduledAt)}: ${item.reason}`).join("\n");
        setError(reasons ? `Nothing was scheduled.\n${reasons}` : "Nothing was scheduled.");
      } else {
        setResult({ client: selected.fullName, data });
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, "Couldn't schedule the session. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  if (result) {
    const { created, skipped } = result.data;
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
        <BackButton />
        <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
          <View className="items-center rounded-[32px] bg-white p-6 shadow-soft shadow-slate-900/5">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
              <MaterialCommunityIcons name="check-circle-outline" size={32} color="#059669" />
            </View>
            <Text className="text-center text-2xl font-bold tracking-tight text-text">
              {created.length > 1 ? `${created.length} sessions scheduled` : "Session scheduled"}
            </Text>
            <Text className="mt-1 text-center text-sm leading-6 text-muted">
              {`${result.client} has been notified and can see ${created.length > 1 ? "them" : "it"} under Appointments.`}
            </Text>
          </View>

          <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="mb-3 text-lg font-bold tracking-tight text-slate-950">Scheduled</Text>
            {created.map((appointment) => (
              <View key={appointment.id} className="mb-2 rounded-[20px] border border-border px-4 py-3">
                <Text className="text-base font-semibold text-text">{formatWhen(appointment.scheduledAt)}</Text>
                <View className="mt-1 flex-row items-center">
                  <MaterialCommunityIcons name="video-outline" size={14} color={appointment.meetingLink ? "#059669" : "#94A3B8"} />
                  <Text className={`ml-1.5 text-sm ${appointment.meetingLink ? "text-emerald-700" : "text-slate-500"}`}>
                    {linkLabel(appointment)}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {skipped.length > 0 ? (
            <View className="mt-5 rounded-[32px] border border-amber-200 bg-amber-50 p-5">
              <Text className="mb-2 text-lg font-bold tracking-tight text-amber-900">{`Skipped (${skipped.length})`}</Text>
              {skipped.map((item) => (
                <Text key={item.scheduledAt} className="mb-1 text-sm leading-5 text-amber-800">
                  {`• ${formatWhen(item.scheduledAt)} — ${item.reason}`}
                </Text>
              ))}
            </View>
          ) : null}

          <View className="mt-6 gap-3">
            <PrimaryButton
              icon="calendar-check-outline"
              title="View sessions"
              onPress={() => navigation.navigate("MainTabs", { screen: "Appointments" })}
            />
            <Pressable onPress={resetForm} className="items-center py-3" accessibilityRole="button">
              <Text className="text-sm font-semibold text-primary">Schedule another</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const visibleMatches = matches.slice(0, VISIBLE_CLIENTS);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView
        className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
        contentContainerClassName="px-5 pb-16 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Schedule Session</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">
          Put a session on a client&apos;s calendar. It is confirmed straight away and shows up in their app with its own join link.
        </Text>

        {canSearchEveryone && coaches.length > 0 ? (
          <View className="mb-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="mb-1 text-[22px] font-bold tracking-tight text-slate-950">Coach</Text>
            <Text className="mb-3 text-sm leading-5 text-muted">As head coach you can book the session on any coach&apos;s calendar.</Text>
            <View className="flex-row flex-wrap">
              {coaches.map((coach) => (
                <GoalChip
                  key={coach.id}
                  label={coach.id === myCoachId ? `Me (${coach.user.fullName})` : coach.user.fullName}
                  selected={(coachId ?? myCoachId) === coach.id}
                  onPress={() => setCoachId(coach.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-[22px] font-bold tracking-tight text-slate-950">Client</Text>

          {selected ? (
            <View className="mb-2 flex-row items-center justify-between rounded-[20px] border border-primary bg-primary/5 px-4 py-3.5">
              <View className="mr-3 flex-1">
                <Text className="text-base font-semibold text-text" numberOfLines={1}>{selected.fullName}</Text>
                <Text className="text-sm text-muted" numberOfLines={1}>{selected.detail}</Text>
              </View>
              <Pressable onPress={() => setSelected(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Choose a different client">
                <MaterialCommunityIcons name="close-circle" size={22} color="#94A3B8" />
              </Pressable>
            </View>
          ) : (
            <>
              <InputField label="Search" placeholder="Name, username or email" value={search} onChangeText={setSearch} autoCapitalize="none" />
              {isLoadingClients || isSearching ? <ActivityIndicator color="#2563EB" /> : null}
              {visibleMatches.map((client) => (
                <Pressable
                  key={client.id}
                  onPress={() => setSelected(client)}
                  accessibilityRole="button"
                  className="mb-2 rounded-[20px] border border-border bg-white px-4 py-3.5"
                >
                  <Text className="text-base font-semibold text-text" numberOfLines={1}>{client.fullName}</Text>
                  <Text className="text-sm text-muted" numberOfLines={1}>{client.detail}</Text>
                </Pressable>
              ))}
              {matches.length > VISIBLE_CLIENTS ? (
                <Text className="px-2 text-sm text-muted">{`Showing ${VISIBLE_CLIENTS} of ${matches.length}. Search to narrow it down.`}</Text>
              ) : null}
              {!isLoadingClients && !isSearching && matches.length === 0 ? (
                <Text className="px-2 text-sm text-muted">
                  {search.trim()
                    ? "No matching clients."
                    : canSearchEveryone
                      ? "Search above to find any client."
                      : "You have no clients yet. Clients assigned to you, or who book you, show up here."}
                </Text>
              ) : null}
            </>
          )}
        </View>

        <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-4 text-[22px] font-bold tracking-tight text-slate-950">When</Text>
          <SessionDateTimePicker date={date} time={time} onChangeDate={setDate} onChangeTime={setTime} durationMinutes={duration} />

          <Text className="mb-2 mt-3 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Length</Text>
          <View className="flex-row flex-wrap">
            {DURATIONS.map((option) => (
              <GoalChip key={option} label={`${option} min`} selected={duration === option} onPress={() => setDuration(option)} />
            ))}
          </View>

          <Text className="mb-2 mt-1 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Repeat weekly</Text>
          <View className="flex-row items-center">
            <Pressable
              onPress={() => setRepeatWeeks((weeks) => Math.max(0, weeks - 1))}
              disabled={repeatWeeks === 0}
              accessibilityRole="button"
              accessibilityLabel="Fewer weeks"
              className={`h-11 w-11 items-center justify-center rounded-full border ${repeatWeeks === 0 ? "border-slate-100 bg-slate-50" : "border-border bg-white"}`}
            >
              <MaterialCommunityIcons name="minus" size={18} color={repeatWeeks === 0 ? "#CBD5E1" : "#0F172A"} />
            </Pressable>
            <Text className="mx-4 min-w-[150px] text-center text-base font-semibold text-text">
              {repeatWeeks === 0 ? "Just once" : `${sessionCount} weekly sessions`}
            </Text>
            <Pressable
              onPress={() => setRepeatWeeks((weeks) => Math.min(MAX_REPEAT_WEEKS, weeks + 1))}
              disabled={repeatWeeks === MAX_REPEAT_WEEKS}
              accessibilityRole="button"
              accessibilityLabel="More weeks"
              className={`h-11 w-11 items-center justify-center rounded-full border ${repeatWeeks === MAX_REPEAT_WEEKS ? "border-slate-100 bg-slate-50" : "border-border bg-white"}`}
            >
              <MaterialCommunityIcons name="plus" size={18} color={repeatWeeks === MAX_REPEAT_WEEKS ? "#CBD5E1" : "#0F172A"} />
            </Pressable>
          </View>

          {firstStart ? (
            <View className="mt-4 flex-row items-start rounded-[20px] bg-blue-50 px-4 py-3">
              <MaterialCommunityIcons name="calendar-clock" size={18} color="#1D4ED8" />
              <Text className="ml-2 flex-1 text-sm leading-5 text-blue-900">
                {repeatWeeks === 0
                  ? `${formatWhen(firstStart)} · ${duration} min`
                  : `${formatWhen(firstStart)} · ${duration} min, then every week until ${formatWhen(lastStart as Date)}`}
              </Text>
            </View>
          ) : time ? null : (
            <Text className="mt-4 px-1 text-sm text-muted">{`Pick a start time${date ? "" : " and date"} to continue.`}</Text>
          )}
        </View>

        <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-4 text-[22px] font-bold tracking-tight text-slate-950">Details</Text>
          <InputField label="Title" placeholder={DEFAULT_TITLE} value={title} onChangeText={setTitle} maxLength={150} />
          <InputField
            label="Meeting link (optional)"
            placeholder="https://meet.google.com/abc-defg-hij"
            value={meetingLink}
            onChangeText={setMeetingLink}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Text className="-mt-2 mb-4 px-2 text-xs leading-5 text-muted">{linkHint}</Text>
          <InputField label="Notes (optional)" placeholder="Anything your client should know" value={notes} onChangeText={setNotes} multiline maxLength={1000} />

          {error ? <Text className="mb-4 px-2 text-sm leading-5 text-orange-600">{error}</Text> : null}
          <PrimaryButton
            icon="calendar-plus"
            title={repeatWeeks > 0 ? `Schedule ${sessionCount} sessions` : "Schedule session"}
            onPress={handleSchedule}
            loading={isSaving}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

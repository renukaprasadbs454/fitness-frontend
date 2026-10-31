import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { createAppointment } from "@/services/appointment.service";
import { createRoom } from "@/services/chat.service";
import { getCoaches, getCoachAvailability, type Coach, type CoachAvailabilitySlot, type DayOfWeek } from "@/services/coach.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { getFavoriteCoachIds, setCoachFavorite } from "@/services/engagement.service";
import MaterialCommunityIcons from "@/components/Icon";
import Animated, { LinearTransition } from "react-native-reanimated";
import { RouteProp, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { useAppStore } from "@/store/appStore";

type Nav = NativeStackNavigationProp<RootStackParamList, "Booking">;

const sessionTypes = ["Strength Training", "Fat Loss", "Nutrition Consultation"];
const durations = [30, 45, 60];
const DAY_NAMES: DayOfWeek[] = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

type Route = RouteProp<RootStackParamList, "Booking">;

type TimeSlotOption = { key: string; startTime: string; endTime: string };

const SLOTS_PER_WINDOW = 5;

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(totalMinutes: number) {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Coach availability is stored as one broad window per day (e.g. 07:00-22:00).
// Turn that into a handful of concrete, pickable start times sized to the
// currently selected session duration, evenly spread across the window.
function buildTimeSlots(windows: CoachAvailabilitySlot[], durationMinutes: number): TimeSlotOption[] {
  const options: TimeSlotOption[] = [];

  windows.forEach((window, windowIdx) => {
    const windowStart = toMinutes(window.startTime);
    const windowEnd = toMinutes(window.endTime);
    const usable = windowEnd - windowStart - durationMinutes;
    if (usable < 0) return;

    const count = usable === 0 ? 1 : Math.min(SLOTS_PER_WINDOW, Math.floor(usable / 15) + 1);

    for (let i = 0; i < count; i++) {
      const rawOffset = count === 1 ? 0 : (usable * i) / (count - 1);
      const offset = Math.round(rawOffset / 15) * 15;
      const start = windowStart + offset;
      options.push({ key: `${windowIdx}-${i}`, startTime: toHHMM(start), endTime: toHHMM(start + durationMinutes) });
    }
  });

  const seenStartTimes = new Set<string>();
  return options.filter((option) => {
    if (seenStartTimes.has(option.startTime)) return false;
    seenStartTimes.add(option.startTime);
    return true;
  });
}

export function BookingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();

  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const assignedCoachId = useAppStore((state) => (state.authUser?.assignedCoachId as string | undefined) ?? undefined);

  // Favourites always sit at the top (original order kept within each group), updating the moment a star is tapped.
  const orderedCoaches = useMemo(
    () => [...coaches].sort((a, b) => Number(favoriteIds.includes(b.id)) - Number(favoriteIds.includes(a.id))),
    [coaches, favoriteIds]
  );

  // Star or unstar a coach right from the picker; the star flips immediately and rolls back on failure.
  const toggleFavorite = async (id: string) => {
    const next = !favoriteIds.includes(id);
    setFavoriteIds((ids) => (next ? [...ids, id] : ids.filter((x) => x !== id)));
    try {
      setFavoriteIds(await setCoachFavorite(id, next));
    } catch {
      setFavoriteIds((ids) => (next ? ids.filter((x) => x !== id) : [...ids, id]));
    }
  };
  const [coachId, setCoachId] = useState<string | undefined>(assignedCoachId ?? route.params?.coachId);
  const [availability, setAvailability] = useState<CoachAvailabilitySlot[]>([]);
  const [sessionType, setSessionType] = useState(sessionTypes[0]);
  const [dateOffset, setDateOffset] = useState(0); // 0=today,1=tomorrow
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotOption>();
  const [duration, setDuration] = useState(durations[0]);
  const [isLoadingCoaches, setIsLoadingCoaches] = useState(true);
  const [loadingCoachId, setLoadingCoachId] = useState<string>();
  const [coachDetails, setCoachDetails] = useState<Coach>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const date = new Date();
  date.setDate(date.getDate() + dateOffset);
  const dateLabel = date.toDateString();
  const dayOfWeek = DAY_NAMES[date.getDay()];

  useEffect(() => {
    if (assignedCoachId) {
      setCoachId(assignedCoachId);
    } else if (route.params?.coachId) {
      setCoachId(route.params.coachId);
    }
    // Always load the directory so assigned users can review every coach.
    // Assigned coach remains the only selectable coach for existing clients.
    Promise.all([getCoaches({ limit: 100 }), getFavoriteCoachIds().catch(() => [] as string[])])
      .then(([{ items }, favorites]) => {
        setFavoriteIds(favorites);
        setCoaches(items);
        // First-time users can book any coach; default to a favourite, then the first.
        if (!assignedCoachId && !route.params?.coachId) setCoachId((items.find((c) => favorites.includes(c.id)) ?? items[0])?.id);
      })
      .catch(() => undefined)
      .finally(() => setIsLoadingCoaches(false));
  }, [assignedCoachId, route.params?.coachId]);

  useEffect(() => {
    if (!coachId) return;
    setSelectedSlot(undefined);
    setLoadingCoachId(coachId);
    getCoachAvailability(coachId)
      .then((items) => setAvailability(items))
      .catch(() => setAvailability([]));
    const selected = coaches.find((coach) => coach.id === coachId);
    if (selected) { setCoachDetails(selected); setLoadingCoachId(undefined); }
    else getCoaches({ limit: 100 }).then(({ items }) => {
      const coach = items.find((item) => item.id === coachId);
      if (coach) setCoachDetails(coach);
    }).catch(() => undefined).finally(() => setLoadingCoachId(undefined));
  }, [coachId, coaches]);

  const slotsForDay = availability.filter((slot) => slot.isActive && slot.dayOfWeek === dayOfWeek);
  const timeSlots = useMemo(() => buildTimeSlots(slotsForDay, duration), [slotsForDay, duration]);

  useEffect(() => {
    setSelectedSlot((prev) => (prev && timeSlots.some((t) => t.startTime === prev.startTime) ? prev : undefined));
  }, [timeSlots]);

  async function handleConfirm() {
    if (!coachId || !selectedSlot) {
      setError("Select a coach and a time slot.");
      return;
    }

    const [hours, minutes] = selectedSlot.startTime.split(":").map(Number);
    const scheduledAt = new Date(date);
    scheduledAt.setHours(hours, minutes, 0, 0);

    setLoading(true);
    setError(undefined);

    try {
      await createAppointment({
        coachId,
        title: sessionType,
        scheduledAt: scheduledAt.toISOString(),
        durationMinutes: duration
      });

      // Best-effort: open a chat room with this coach so the user can
      // message them right away. Non-fatal if it fails — the booking itself
      // already succeeded, and CoachDetailScreen's "Message" button covers
      // this same action separately.
      await createRoom(coachId).catch(() => undefined);

      navigation.navigate("MainTabs", { screen: "Appointments" });
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to book this session."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Book Session</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Quickly schedule a session with your coach.</Text>

        <SectionHeader title="Coach" subtitle="Tap the star to add a coach to your favourites" />
        <View className="mb-4 rounded-[20px] bg-white p-4">
          {isLoadingCoaches ? <ActivityIndicator color="#2563EB" /> : null}
          {orderedCoaches.map((c) => (
            <Animated.View key={c.id} layout={LinearTransition.duration(350)}>
              <View className="mb-3 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                <Pressable
                  onPress={() => { if (!assignedCoachId) setCoachId(c.id); }}
                  disabled={Boolean(assignedCoachId && assignedCoachId !== c.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: coachId === c.id, disabled: Boolean(assignedCoachId && assignedCoachId !== c.id) }}
                  accessibilityLabel={`${c.user.fullName}${assignedCoachId === c.id ? ", your assigned coach" : ""}${coachId === c.id ? ", selected for booking" : ""}`}
                  className={`p-4 ${coachId === c.id ? "bg-primary" : "bg-slate-50"} ${assignedCoachId && assignedCoachId !== c.id ? "opacity-70" : ""}`}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                      <View className="flex-row flex-wrap items-center">
                        <Text className={`text-base font-semibold ${coachId === c.id ? "text-white" : "text-slate-900"}`}>{c.user.fullName}</Text>
                        {assignedCoachId === c.id ? <Text className={`ml-2 text-xs font-semibold ${coachId === c.id ? "text-blue-100" : "text-primary"}`}>Your coach</Text> : null}
                      </View>
                      {c.bio ? <Text numberOfLines={2} className={`mt-1 text-sm leading-5 ${coachId === c.id ? "text-blue-100" : "text-slate-600"}`}>{c.bio}</Text> : null}
                      {c.specialties?.length ? <Text className={`mt-2 text-xs font-semibold ${coachId === c.id ? "text-blue-100" : "text-slate-600"}`}>{c.specialties.join(" · ")}</Text> : null}
                      {c.experienceYears != null ? <Text className={`mt-1 text-xs ${coachId === c.id ? "text-blue-100" : "text-slate-500"}`}>{c.experienceYears} years experience</Text> : null}
                    </View>
                    {coachId === c.id ? <MaterialCommunityIcons name="check-circle" size={22} color="#FFFFFF" /> : null}
                  </View>
                </Pressable>
                <View className="flex-row items-center justify-between border-t border-slate-200 bg-white px-4 py-2">
                  <Pressable
                    onPress={() => navigation.navigate("CoachDetail", { coachId: c.id })}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${c.user.fullName}'s full profile`}
                    className="flex-row items-center py-2 pr-4"
                  >
                    <Text className="text-sm font-semibold text-primary">View full profile</Text>
                    <MaterialCommunityIcons name="open-in-new" size={16} color="#2563EB" style={{ marginLeft: 5 }} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleFavorite(c.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={favoriteIds.includes(c.id) ? `Remove ${c.user.fullName} from favourites` : `Add ${c.user.fullName} to favourites`}
                    className="flex-row items-center py-2 pl-4"
                  >
                    <MaterialCommunityIcons name={favoriteIds.includes(c.id) ? "star" : "star-outline"} size={19} color={favoriteIds.includes(c.id) ? "#F59E0B" : "#94A3B8"} />
                    <Text className="ml-1.5 text-xs text-slate-500">{favoriteIds.includes(c.id) ? "Saved" : "Favourite"}</Text>
                  </Pressable>
                </View>
              </View>
            </Animated.View>
          ))}
          {!isLoadingCoaches && coaches.length === 0 ? <Text className="text-sm text-slate-500">No coaches available yet.</Text> : null}
        </View>
        {assignedCoachId ? (
          <Pressable onPress={() => navigation.navigate("CoachDetail", { coachId: assignedCoachId })} className="-mt-2 mb-5">
            <Text className="text-sm leading-5 text-muted">
              Need to change your coach? <Text className="font-semibold text-primary">Report your existing coach</Text> if you are facing a problem. An admin will review your request.
            </Text>
          </Pressable>
        ) : null}

        {coachDetails ? (
          <View className="mb-5 rounded-[24px] border border-slate-100 bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="text-lg font-bold text-slate-900">{coachDetails.user.fullName}</Text>
            {coachDetails.bio ? <Text className="mt-2 text-sm leading-6 text-slate-600">{coachDetails.bio}</Text> : <Text className="mt-2 text-sm text-slate-500">Coach profile</Text>}
            {coachDetails.specialties?.length ? <Text className="mt-3 text-sm font-semibold text-primary">{coachDetails.specialties.join(" · ")}</Text> : null}
            {coachDetails.experienceYears != null ? <Text className="mt-2 text-sm text-slate-600">{coachDetails.experienceYears} years experience</Text> : null}
          </View>
        ) : loadingCoachId ? <ActivityIndicator className="mb-4" color="#2563EB" /> : null}

        <SectionHeader title="Session Type" />
        <View className="mb-4 rounded-[20px] bg-white p-4">
          {sessionTypes.map((s) => (
            <Pressable key={s} onPress={() => setSessionType(s)} className={`mb-2 rounded-lg p-3 ${sessionType === s ? "bg-primary" : "bg-slate-100"}`}>
              <Text className={`${sessionType === s ? "text-white" : "text-slate-800"}`}>{s}</Text>
            </Pressable>
          ))}
        </View>

        <SectionHeader title="Date" />
        <View className="mb-4 rounded-[20px] bg-white p-4 flex-row">
          <Pressable onPress={() => setDateOffset(0)} className={`mr-3 rounded-lg p-3 ${dateOffset === 0 ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${dateOffset === 0 ? "text-white" : "text-slate-800"}`}>Today</Text>
            <Text className="text-xs text-slate-600">{new Date().toDateString()}</Text>
          </Pressable>
          <Pressable onPress={() => setDateOffset(1)} className={`rounded-lg p-3 ${dateOffset === 1 ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${dateOffset === 1 ? "text-white" : "text-slate-800"}`}>Tomorrow</Text>
            <Text className="text-xs text-slate-600">{new Date(Date.now() + 86400000).toDateString()}</Text>
          </Pressable>
        </View>

        <SectionHeader title="Duration" />
        <View className="mb-4 rounded-[20px] bg-white p-4 flex-row">
          {durations.map((d) => (
            <Pressable key={d} onPress={() => setDuration(d)} className={`mr-3 rounded-lg p-3 ${duration === d ? "bg-primary" : "bg-slate-100"}`}>
              <Text className={`${duration === d ? "text-white" : "text-slate-800"}`}>{d} mins</Text>
            </Pressable>
          ))}
        </View>

        <SectionHeader title="Time" />
        <View className="mb-6 rounded-[20px] bg-white p-4">
          {slotsForDay.length === 0 ? (
            <Text className="text-sm text-slate-500">No availability for {dateLabel}.</Text>
          ) : timeSlots.length === 0 ? (
            <Text className="text-sm text-slate-500">No {duration}-min slots fit this coach's hours on {dateLabel}. Try a shorter duration.</Text>
          ) : (
            timeSlots.map((slot) => (
              <Pressable
                key={slot.key}
                onPress={() => setSelectedSlot(slot)}
                className={`mb-2 rounded-lg p-3 ${selectedSlot?.startTime === slot.startTime ? "bg-primary" : "bg-slate-100"}`}
              >
                <Text className={`${selectedSlot?.startTime === slot.startTime ? "text-white" : "text-slate-800"}`}>
                  {slot.startTime} – {slot.endTime}
                </Text>
              </Pressable>
            ))
          )}
        </View>

        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}
        <PrimaryButton title="Confirm Booking" onPress={handleConfirm} loading={loading} />
      </ScrollView>
    </SafeAreaView>
  );
}

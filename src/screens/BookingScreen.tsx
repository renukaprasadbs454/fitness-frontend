import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { InputField } from "@/components/InputField";
import { createAppointment } from "@/services/appointment.service";
import { createRoom } from "@/services/chat.service";
import { requiresMembership } from "@/services/package.service";
import { sendConsultationCode, verifyConsultationCode } from "@/services/commerce.service";
import { getCoaches, getCoachAvailability, getCoachBookingWindows, type Coach, type CoachAvailabilitySlot, type CoachBookedWindow, type DayOfWeek } from "@/services/coach.service";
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

const sessionTypes = ["Strength Training", "Fat Loss", "Nutrition Consultation", "Psychologist Consultation"];
const DAY_NAMES: DayOfWeek[] = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

type Route = RouteProp<RootStackParamList, "Booking">;

type TimeSlotOption = { key: string; startTime: string; endTime: string; booked?: boolean };

const BOOKING_DAYS = 28;

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(totalMinutes: number) {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Only create slots inside active coach windows. Each candidate starts on a
// 30-minute cadence; overlapping appointments remain visible but cannot be selected.
function buildTimeSlots(windows: CoachAvailabilitySlot[], date: Date, durationMinutes: number, bookings: CoachBookedWindow[] = []): TimeSlotOption[] {
  const options: TimeSlotOption[] = [];
  const now = new Date();

  windows.forEach((window, windowIdx) => {
    const windowStart = toMinutes(window.startTime);
    const windowEnd = toMinutes(window.endTime);
    const usable = windowEnd - windowStart - durationMinutes;
    if (usable < 0) return;
    for (let start = windowStart; start <= windowStart + usable; start += 30) {
      const startTime = toHHMM(start);
      const selectedDateTime = new Date(date);
      const [hours, minutes] = startTime.split(":").map(Number);
      selectedDateTime.setHours(hours, minutes, 0, 0);
      if (selectedDateTime <= now) continue;
      const end = start + durationMinutes;
      const startsAt = new Date(date);
      startsAt.setHours(Math.floor(start / 60), start % 60, 0, 0);
      const endsAt = new Date(date);
      endsAt.setHours(Math.floor(end / 60), end % 60, 0, 0);
      const overlapsBooking = bookings.some((booking) => {
        const bookedStart = new Date(booking.scheduledAt);
        const bookedEnd = new Date(bookedStart.getTime() + booking.durationMinutes * 60000);
        return startsAt < bookedEnd && endsAt > bookedStart;
      });
      options.push({ key: `${windowIdx}-${start}`, startTime, endTime: toHHMM(end), booked: overlapsBooking });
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
  const assignedCoach = coaches.find((coach) => coach.id === assignedCoachId);
  const otherCoaches = orderedCoaches.filter((coach) => coach.id !== assignedCoachId);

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
  const [bookedWindows, setBookedWindows] = useState<CoachBookedWindow[]>([]);
  const bookingKind = route.params?.bookingKind ?? "STANDARD";
  const isConsultation = bookingKind === "CONSULTATION";
  const consultationUsesSms = isConsultation && route.params?.consultationVerification !== "ACCOUNT_PHONE";
  const needsConsultationPhone = isConsultation && !consultationUsesSms && !route.params?.hasConsultationPhone;
  const durationMinutes = isConsultation ? 30 : 60;
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [consultationToken, setConsultationToken] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [sessionType, setSessionType] = useState(sessionTypes[0]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotOption>();
  const [isLoadingCoaches, setIsLoadingCoaches] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const date = selectedDate;
  const dateLabel = date.toDateString();
  const dayOfWeek = DAY_NAMES[date.getDay()];

  const loadCoaches = async () => {
    const [{ items }, favorites] = await Promise.all([getCoaches({ limit: 100 }), getFavoriteCoachIds().catch(() => [] as string[])]);
    setFavoriteIds(favorites);
    setCoaches(items);
    if (!assignedCoachId && !route.params?.coachId) {
      setCoachId((current) => current && items.some((coach) => coach.id === current)
        ? current
        : (items.find((coach) => favorites.includes(coach.id)) ?? items[0])?.id);
    }
  };

  const refreshBooking = async () => {
    setRefreshing(true);
    try {
      await loadCoaches();
      if (coachId) await loadCoachBookingData(coachId);
    } catch {
      setError("Could not refresh coaches and availability. Please try again.");
    } finally {
      setRefreshing(false);
    }
  };

  const dateOptions = useMemo(() => Array.from({ length: BOOKING_DAYS }, (_, index) => {
    const option = new Date();
    option.setHours(0, 0, 0, 0);
    option.setDate(option.getDate() + index);
    return option;
  }), []);

  const bookingRange = useMemo(() => {
    const from = new Date(dateOptions[0]);
    const to = new Date(dateOptions[dateOptions.length - 1]);
    to.setDate(to.getDate() + 1);
    return { from, to };
  }, [dateOptions]);

  const loadCoachBookingData = async (id: string) => {
    const [slots, bookings] = await Promise.all([
      getCoachAvailability(id),
      getCoachBookingWindows(id, bookingRange.from, bookingRange.to)
    ]);
    setAvailability(slots);
    setBookedWindows(bookings);
  };

  useEffect(() => {
    if (assignedCoachId) {
      setCoachId(assignedCoachId);
    } else if (route.params?.coachId) {
      setCoachId(route.params.coachId);
    }
    // Always load the directory so assigned users can review every coach.
    // Assigned coach remains the only selectable coach for existing clients.
    loadCoaches()
      .catch(() => undefined)
      .finally(() => setIsLoadingCoaches(false));
  }, [assignedCoachId, route.params?.coachId]);

  useEffect(() => {
    if (!coachId) return;
    setSelectedSlot(undefined);
    loadCoachBookingData(coachId)
      .catch(() => { setAvailability([]); setBookedWindows([]); });
  }, [coachId, bookingRange]);

  const slotsForDay = availability.filter((slot) => slot.isActive && slot.dayOfWeek === dayOfWeek);
  const bookingsForDay = bookedWindows.filter((booking) => new Date(booking.scheduledAt).toDateString() === date.toDateString());
  const timeSlots = useMemo(() => {
    return buildTimeSlots(slotsForDay, date, durationMinutes, bookingsForDay)
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  }, [slotsForDay, date, durationMinutes, bookedWindows]);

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
      if (consultationUsesSms && !consultationToken) {
        setError("Verify your phone number first.");
        return;
      }
      await createAppointment({
        coachId,
        title: isConsultation ? "Free consultation" : sessionType,
        scheduledAt: scheduledAt.toISOString(),
        durationMinutes: isConsultation ? undefined : durationMinutes,
        bookingKind,
        consultationToken: consultationUsesSms ? consultationToken : undefined,
        consultationPhone: needsConsultationPhone ? phone.trim() : undefined
      });

      // Best-effort: open a chat room with this coach so the user can
      // message them right away. Non-fatal if it fails — the booking itself
      // already succeeded, and CoachDetailScreen's "Message" button covers
      // this same action separately.
      await createRoom(coachId).catch(() => undefined);

      navigation.navigate("MainTabs", { screen: "Appointments" });
    } catch (err) {
      if (requiresMembership(err)) {
        navigation.navigate("Packages", { coachId });
        return;
      }
      setError(getAuthErrorMessage(err, "Unable to book this session."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerification() {
    setVerifying(true);
    setError(undefined);
    try {
      if (challenge) {
        const result = await verifyConsultationCode(challenge, code);
        setConsultationToken(result.consultationToken);
      } else {
        const result = await sendConsultationCode(phone);
        setChallenge(result.challenge);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to verify your phone.");
    } finally {
      setVerifying(false);
    }
  }

  const renderCoachCard = (c: Coach) => (
    <Animated.View key={c.id} layout={LinearTransition.duration(350)}>
      <View className={`mb-3 rounded-2xl border border-slate-100 p-4 ${coachId === c.id ? "bg-primary" : "bg-slate-50"} ${assignedCoachId && assignedCoachId !== c.id ? "opacity-70" : ""}`}>
        <View className="flex-row items-center">
          <Pressable
            onPress={() => { if (!assignedCoachId) setCoachId(c.id); }}
            disabled={Boolean(assignedCoachId && assignedCoachId !== c.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: coachId === c.id, disabled: Boolean(assignedCoachId && assignedCoachId !== c.id) }}
            accessibilityLabel={`${c.user.fullName}${assignedCoachId === c.id ? ", your assigned coach" : ""}${coachId === c.id ? ", selected for booking" : ""}`}
            className="flex-1 flex-row flex-wrap items-center"
          >
            <Text className={`text-base font-semibold ${coachId === c.id ? "text-white" : "text-slate-900"}`}>{c.user.fullName}</Text>
            {assignedCoachId === c.id ? <Text className={`ml-2 text-xs font-semibold ${coachId === c.id ? "text-blue-100" : "text-primary"}`}>Your coach</Text> : null}
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate("CoachDetail", { coachId: c.id })}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`View ${c.user.fullName}'s full profile`}
            className="ml-2 h-9 w-9 items-center justify-center rounded-full"
          >
            <MaterialCommunityIcons name="eye-outline" size={20} color={coachId === c.id ? "#DBEAFE" : "#2563EB"} />
          </Pressable>
          <Pressable
            onPress={() => toggleFavorite(c.id)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={favoriteIds.includes(c.id) ? `Remove ${c.user.fullName} from favourites` : `Add ${c.user.fullName} to favourites`}
            className="ml-1 h-9 w-9 items-center justify-center rounded-full"
          >
            <MaterialCommunityIcons name={favoriteIds.includes(c.id) ? "star" : "star-outline"} size={20} color={favoriteIds.includes(c.id) ? "#F59E0B" : coachId === c.id ? "#DBEAFE" : "#94A3B8"} />
          </Pressable>
        </View>
        <Pressable
          onPress={() => { if (!assignedCoachId) setCoachId(c.id); }}
          disabled={Boolean(assignedCoachId && assignedCoachId !== c.id)}
          accessibilityRole="button"
          className="mt-1"
        >
          {c.bio ? <Text numberOfLines={2} className={`text-sm leading-5 ${coachId === c.id ? "text-blue-100" : "text-slate-600"}`}>{c.bio}</Text> : null}
          {c.specialties?.length ? <Text className={`mt-2 text-xs font-semibold ${coachId === c.id ? "text-blue-100" : "text-slate-600"}`}>{c.specialties.join(" · ")}</Text> : null}
          {c.experienceYears != null ? <Text className={`mt-1 text-xs ${coachId === c.id ? "text-blue-100" : "text-slate-500"}`}>{c.experienceYears} years experience</Text> : null}
        </Pressable>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView
        className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
        contentContainerClassName="px-5 pb-32 pt-5"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshBooking} tintColor="#2563EB" colors={["#2563EB"]} />}
      >
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">{isConsultation ? "Book free consultation" : "Book Session"}</Text>
        {consultationUsesSms ? (
          <View className="mb-5 rounded-[20px] bg-white p-4">
            <Text className="mb-3 text-sm text-muted">Verify your phone by SMS to book your one free consultation.</Text>
            {consultationToken ? <Text className="font-semibold text-emerald-700">Phone verified</Text> : (
              <>
                <InputField label="Phone number" placeholder="+91 98765 43210" keyboardType="phone-pad"
                  value={phone} onChangeText={setPhone} editable={!challenge && !verifying} maxLength={32} />
                {challenge ? (
                  <InputField label="SMS code" placeholder="Verification code" keyboardType="number-pad"
                    textContentType="oneTimeCode" value={code} onChangeText={setCode} editable={!verifying} maxLength={10} />
                ) : null}
                <PrimaryButton title={challenge ? "Verify code" : "Send SMS code"} onPress={handleVerification}
                  loading={verifying} disabled={challenge ? code.trim().length < 4 : phone.trim().length < 8} />
              </>
            )}
            {challenge ? (
              <Pressable disabled={verifying || loading} onPress={() => { setChallenge(""); setCode(""); setConsultationToken(""); }}>
                <Text className="mt-3 font-semibold text-primary">Change number or request a new code</Text>
              </Pressable>
            ) : null}
            {error ? <Text className="mt-3 text-sm text-orange-600">{error}</Text> : null}
          </View>
        ) : isConsultation ? (
          <View className="mb-5 rounded-[20px] bg-white p-4">
            <Text className="text-sm text-muted">{needsConsultationPhone
              ? "Add a phone number to your account to book your one free consultation."
              : "This booking uses the phone number on your FitNerve account."}</Text>
            {needsConsultationPhone ? (
              <View className="mt-3">
                <InputField label="Phone number" placeholder="+91 98765 43210" keyboardType="phone-pad"
                  value={phone} onChangeText={setPhone} editable={!loading} maxLength={32} />
              </View>
            ) : null}
          </View>
        ) : <Text className="mb-6 text-sm text-muted">{bookingKind === "SESSION_CREDIT" ? "This booking uses one extra session credit." : "Choose a time with your coach."}</Text>}

        <SectionHeader title="Coach" subtitle="Tap the star to add a coach to your favourites" />
        <View className="mb-4 rounded-[20px] bg-white p-4">
          {isLoadingCoaches ? <ActivityIndicator color="#2563EB" /> : null}
          {assignedCoach ? <Text className="mb-2 mt-1 text-xs font-bold uppercase tracking-wider text-primary">Your assigned coach</Text> : null}
          {assignedCoach ? renderCoachCard(assignedCoach) : null}
          {assignedCoach && otherCoaches.length > 0 ? <Text className="mb-2 mt-2 text-xs font-bold uppercase tracking-wider text-slate-500">Other coaches</Text> : null}
          {(assignedCoach ? otherCoaches : orderedCoaches).map(renderCoachCard)}
          {!isLoadingCoaches && coaches.length === 0 ? <Text className="text-sm text-slate-500">No coaches available yet.</Text> : null}
        </View>
        {assignedCoachId ? (
          <Pressable onPress={() => navigation.navigate("CoachDetail", { coachId: assignedCoachId })} className="-mt-2 mb-5">
            <Text className="text-sm leading-5 text-muted">
              Need to change your coach? <Text className="font-semibold text-primary">Report your existing coach</Text> if you are facing a problem. An admin will review your request.
            </Text>
          </Pressable>
        ) : null}

        {!isConsultation ? <>
        <SectionHeader title="Session Type" />
        <View className="mb-4 rounded-[20px] bg-white p-4">
          {sessionTypes.map((s) => (
            <Pressable key={s} onPress={() => setSessionType(s)} className={`mb-2 rounded-lg p-3 ${sessionType === s ? "bg-primary" : "bg-slate-100"}`}>
              <Text className={`${sessionType === s ? "text-white" : "text-slate-800"}`}>{s}</Text>
            </Pressable>
          ))}
        </View>
        </> : null}

        <SectionHeader title="Date" subtitle="Green dates have an opening for the selected duration; red dates have no free time." />
        <View className="mb-4 rounded-[20px] bg-white p-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="pr-2">
            {dateOptions.map((option) => {
              const dayWindows = availability.filter((slot) => slot.isActive && slot.dayOfWeek === DAY_NAMES[option.getDay()]);
              const dayBookings = bookedWindows.filter((booking) => new Date(booking.scheduledAt).toDateString() === option.toDateString());
              const generatedSlots = buildTimeSlots(dayWindows, option, durationMinutes, dayBookings);
              const available = generatedSlots.some((slot) => !slot.booked);
              const fullyBooked = generatedSlots.length > 0 && !available;
              const isSelected = option.toDateString() === date.toDateString();
              const label = option.toDateString() === new Date().toDateString() ? "Today" : option.toLocaleDateString(undefined, { weekday: "short" });
              return (
                <Pressable
                  key={option.toISOString()}
                  onPress={() => { setSelectedDate(option); setSelectedSlot(undefined); }}
                  className={`mr-2 min-w-[68px] items-center rounded-xl border px-3 py-2 ${isSelected ? "border-primary bg-primary" : available ? "border-emerald-200 bg-emerald-50" : "border-red-100 bg-red-50"}`}
                >
                  <Text className={`text-xs font-semibold ${isSelected ? "text-white" : available ? "text-emerald-700" : "text-red-400"}`}>{label}</Text>
                  <Text className={`mt-1 text-base font-bold ${isSelected ? "text-white" : available ? "text-emerald-800" : "text-red-500"}`}>{option.getDate()}</Text>
                  <Text className={`text-[10px] ${isSelected ? "text-blue-100" : available ? "text-emerald-600" : "text-red-400"}`}>{available ? "Available" : fullyBooked ? "Booked" : "Unavailable"}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <SectionHeader title="Time" subtitle={`${durationMinutes}-minute sessions · new start times every 30 minutes.`} />
        <View className="mb-6 rounded-[20px] bg-white p-4">
          {timeSlots.length > 0 ? (
            timeSlots.map((slot) => (
              <Pressable
                key={slot.key}
                onPress={() => { if (!slot.booked) setSelectedSlot(slot); }}
                disabled={slot.booked}
                accessibilityState={{ disabled: Boolean(slot.booked), selected: selectedSlot?.startTime === slot.startTime }}
                className={`mb-2 flex-row items-center justify-between rounded-lg p-3 ${slot.booked ? "bg-amber-50" : selectedSlot?.startTime === slot.startTime ? "bg-primary" : "bg-slate-100"}`}
              >
                <Text className={`${selectedSlot?.startTime === slot.startTime ? "text-white" : "text-slate-800"}`}>
                  {slot.startTime} – {slot.endTime}
                </Text>
                {slot.booked ? <Text className="text-xs font-semibold text-amber-700">Session booked</Text> : null}
              </Pressable>
            ))
          ) : slotsForDay.length === 0 ? (
            <Text className="text-sm text-slate-500">No coach availability for {dateLabel}.</Text>
          ) : (
            <Text className="text-sm text-slate-500">No {durationMinutes}-minute sessions are available on {dateLabel}. Choose a green date or another coach.</Text>
          )}
        </View>

        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}
        <PrimaryButton title="Confirm Booking" onPress={handleConfirm} loading={loading}
          disabled={(consultationUsesSms && !consultationToken) || (needsConsultationPhone && phone.trim().length < 8)} />
      </ScrollView>
    </SafeAreaView>
  );
}

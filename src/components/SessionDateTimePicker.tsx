import { useEffect, useMemo } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

// A date + time chooser built from plain chips, so it behaves identically on the
// web build and on Android/iOS (no native date-picker dependency).

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_KEYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// 05:00 – 21:30 in half-hour steps.
export const TIME_OPTIONS: string[] = Array.from({ length: 34 }, (_, i) => {
  const minutes = 5 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

export function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Merges a calendar day with an "HH:mm" time into one local Date. */
export function combineDateTime(date: Date, hhmm: string) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  const result = new Date(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export function formatTimeLabel(hhmm: string) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const display = hours % 12 === 0 ? 12 : hours % 12;
  return `${display}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function toHHMM(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function toMinutes(hhmm: string) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

/** One weekly window a coach can be booked in (the shape returned by the availability API). */
export type AvailabilityWindow = { dayOfWeek: string; startTime: string; endTime: string; isActive?: boolean };

/** Start times on `date` that fit a session of `durationMinutes` inside the coach's weekly windows. */
function windowsForDay(availability: AvailabilityWindow[], date: Date) {
  const key = DAY_KEYS[date.getDay()];
  return availability.filter((w) => w.isActive !== false && w.dayOfWeek === key);
}

function startsWithinWindows(windows: AvailabilityWindow[], durationMinutes: number) {
  const starts = new Set<string>();
  windows.forEach((window) => {
    const start = toMinutes(window.startTime);
    const lastStart = toMinutes(window.endTime) - durationMinutes;
    for (let minute = start; minute <= lastStart; minute += 30) {
      starts.add(`${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);
    }
  });
  return [...starts].sort();
}

type Props = {
  date?: Date;
  time?: string;
  onChangeDate: (date: Date) => void;
  /** Called with undefined when the chosen time stops being valid (e.g. a different day was picked). */
  onChangeTime: (hhmm: string | undefined) => void;
  /** How many days ahead can be chosen (default 28). */
  days?: number;
  /**
   * The coach's weekly availability. When it has any windows, only days and start times
   * inside them can be picked — the same rule the server applies to client bookings.
   * Leave undefined for a coach picking their own time (no restriction).
   */
  availability?: AvailabilityWindow[];
  /** Length of the session, used to make sure it ends inside an availability window. */
  durationMinutes?: number;
};

export function SessionDateTimePicker({ date, time, onChangeDate, onChangeTime, days = 28, availability, durationMinutes = 45 }: Props) {
  const today = useMemo(() => startOfDay(new Date()), []);
  // undefined means an unrestricted picker for a coach; an empty list means
  // the client has no bookable coach windows and must not see generic times.
  const restricted = availability !== undefined;

  const dayOptions = useMemo(
    () =>
      Array.from({ length: days }, (_, i) => {
        const day = new Date(today);
        day.setDate(today.getDate() + i);
        return day;
      }),
    [today, days]
  );

  // For clients, generate the same 30-minute starts from each active coach
  // window as the booking screen. Coaches can choose from the general grid.
  const timeOptions = useMemo(() => {
    if (!restricted || !availability) return TIME_OPTIONS;
    if (!date) return [];
    const windows = windowsForDay(availability, date);
    return startsWithinWindows(windows, durationMinutes);
  }, [restricted, availability, date, durationMinutes]);

  // Drop a chosen time that no longer fits (another day or a longer session was picked).
  useEffect(() => {
    if (restricted && time && !timeOptions.includes(time)) onChangeTime(undefined);
  }, [restricted, time, timeOptions, onChangeTime]);

  const now = Date.now();

  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 grow-0" contentContainerClassName="pr-4">
        {dayOptions.map((day) => {
          const selected = date ? isSameDay(day, date) : false;
          const dayWindows = restricted && availability ? windowsForDay(availability, day) : [];
          const unavailable = restricted && startsWithinWindows(dayWindows, durationMinutes).length === 0;
          return (
            <Pressable
              key={day.toISOString()}
              disabled={unavailable}
              onPress={() => onChangeDate(day)}
              accessibilityRole="button"
              accessibilityLabel={day.toDateString()}
              className={`mr-2 min-w-[64px] items-center rounded-2xl border px-3 py-3 ${
                selected ? "border-primary bg-primary" : unavailable ? "border-slate-100 bg-slate-50" : "border-border bg-white"
              }`}
            >
              <Text className={`text-xs font-semibold ${selected ? "text-blue-100" : unavailable ? "text-slate-300" : "text-slate-500"}`}>
                {isSameDay(day, today) ? "Today" : DAY_NAMES[day.getDay()]}
              </Text>
              <Text className={`mt-1 text-base font-bold ${selected ? "text-white" : unavailable ? "text-slate-300" : "text-slate-900"}`}>
                {day.getDate()}
              </Text>
              <Text className={`text-xs ${selected ? "text-blue-100" : unavailable ? "text-slate-300" : "text-slate-500"}`}>
                {MONTH_NAMES[day.getMonth()]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text className="mb-2 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Start time</Text>
      {!date ? (
        <Text className="text-sm text-slate-500">Pick a date first.</Text>
      ) : timeOptions.length === 0 ? (
        <Text className="text-sm text-slate-500">No times are available on this day.</Text>
      ) : (
        <View className="flex-row flex-wrap">
          {timeOptions.map((option) => {
            const selected = time === option;
            // A time that has already passed today can't be chosen.
            const past = combineDateTime(date, option).getTime() <= now;
            return (
              <Pressable
                key={option}
                disabled={past}
                onPress={() => onChangeTime(option)}
                accessibilityRole="button"
                accessibilityLabel={formatTimeLabel(option)}
                className={`mb-2 mr-2 rounded-full border px-3.5 py-2.5 ${
                  selected ? "border-primary bg-primary" : past ? "border-slate-100 bg-slate-50" : "border-border bg-white"
                }`}
              >
                <Text className={`text-sm font-semibold ${selected ? "text-white" : past ? "text-slate-300" : "text-slate-800"}`}>
                  {formatTimeLabel(option)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

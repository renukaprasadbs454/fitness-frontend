import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { GoalChip } from "@/components/GoalChip";
import { PrimaryButton } from "@/components/PrimaryButton";
import { formatTimeLabel } from "@/components/SessionDateTimePicker";
import {
  addAvailabilitySlot,
  deleteAvailabilitySlot,
  getCoachAvailability,
  updateAvailabilitySlot,
  type CoachAvailabilitySlot,
  type DayOfWeek
} from "@/services/coach.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { confirmAction } from "@/utils/alerts";

const DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const DAY_LABEL: Record<DayOfWeek, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun"
};

// 05:00 – 23:30 in half-hour steps.
const BASE_TIMES = Array.from({ length: 38 }, (_, i) => {
  const minutes = 5 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

const byDayThenTime = (a: CoachAvailabilitySlot, b: CoachAvailabilitySlot) =>
  DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime);

function TimeRow({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <View className="mb-3">
      <Text className="mb-2 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="grow-0" contentContainerClassName="pr-4">
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${formatTimeLabel(option)}`}
              className={`mr-2 rounded-full border px-3.5 py-2.5 ${selected ? "border-primary bg-primary" : "border-border bg-white"}`}
            >
              <Text className={`text-sm font-semibold ${selected ? "text-white" : "text-slate-800"}`}>{formatTimeLabel(option)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** A coach's weekly bookable hours: add, edit, switch off or delete each slot. */
export function AvailabilityManager({ coachId }: { coachId: string }) {
  const [slots, setSlots] = useState<CoachAvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [day, setDay] = useState<DayOfWeek>("MONDAY");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setSlots([...(await getCoachAvailability(coachId))].sort(byDayThenTime));
    } catch (err) {
      setError(getAuthErrorMessage(err, "Couldn't load your slots."));
    } finally {
      setIsLoading(false);
    }
  }, [coachId]);

  useEffect(() => {
    load();
  }, [load]);

  // Slots made elsewhere (the portal) can use times off the half-hour grid; keep them selectable.
  const timeOptions = useMemo(() => [...new Set([...BASE_TIMES, start, end])].sort(), [start, end]);

  const resetForm = () => {
    setEditingId(null);
    setDay("MONDAY");
    setStart("09:00");
    setEnd("10:00");
    setError(undefined);
  };

  const startEdit = (slot: CoachAvailabilitySlot) => {
    setEditingId(slot.id);
    setDay(slot.dayOfWeek);
    setStart(slot.startTime);
    setEnd(slot.endTime);
    setError(undefined);
  };

  const save = async () => {
    setError(undefined);
    if (start >= end) {
      setError("The start time must be before the end time.");
      return;
    }
    setIsSaving(true);
    try {
      if (editingId) {
        await updateAvailabilitySlot(coachId, editingId, { dayOfWeek: day, startTime: start, endTime: end });
      } else {
        await addAvailabilitySlot(coachId, { dayOfWeek: day, startTime: start, endTime: end });
      }
      resetForm();
      await load();
    } catch (err) {
      setError(getAuthErrorMessage(err, "Couldn't save the slot. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const toggle = async (slot: CoachAvailabilitySlot) => {
    try {
      await updateAvailabilitySlot(coachId, slot.id, { isActive: !slot.isActive });
      await load();
    } catch (err) {
      setError(getAuthErrorMessage(err, "Couldn't update the slot."));
    }
  };

  const remove = (slot: CoachAvailabilitySlot) => {
    const only = slots.length === 1;
    confirmAction(
      "Delete this slot?",
      `${DAY_LABEL[slot.dayOfWeek]} ${formatTimeLabel(slot.startTime)} – ${formatTimeLabel(slot.endTime)}. Sessions already booked aren't affected.${
        only ? " It's your only slot, so with none left clients can book at any time of day." : ""
      }`,
      async () => {
        try {
          await deleteAvailabilitySlot(coachId, slot.id);
          if (editingId === slot.id) resetForm();
          await load();
        } catch (err) {
          setError(getAuthErrorMessage(err, "Couldn't delete the slot."));
        }
      },
      "Delete"
    );
  };

  return (
    <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
      <Text className="text-[22px] font-bold tracking-tight text-slate-950">Weekly availability</Text>
      <Text className="mb-4 mt-1 text-sm leading-5 text-muted">The hours clients can book you. Turn a slot off to hide it without deleting it.</Text>

      {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
      {!isLoading && slots.length === 0 ? <Text className="mb-3 text-sm text-muted">No slots yet. Add your first one below.</Text> : null}

      {slots.map((slot) => (
        <View
          key={slot.id}
          className={`mb-3 rounded-[20px] border px-4 py-3 ${editingId === slot.id ? "border-primary bg-primary/5" : "border-border bg-white"}`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-text">{`${DAY_LABEL[slot.dayOfWeek]} · ${formatTimeLabel(slot.startTime)} – ${formatTimeLabel(slot.endTime)}`}</Text>
              <Text className={`mt-0.5 text-xs font-semibold ${slot.isActive ? "text-emerald-600" : "text-slate-400"}`}>{slot.isActive ? "Active" : "Off"}</Text>
            </View>
            <Pressable onPress={() => startEdit(slot)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Edit slot" className="mr-2 h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <MaterialCommunityIcons name="pencil-outline" size={16} color="#1D4ED8" />
            </Pressable>
            <Pressable onPress={() => remove(slot)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Delete slot" className="h-10 w-10 items-center justify-center rounded-full bg-red-50">
              <MaterialCommunityIcons name="trash-can-outline" size={16} color="#DC2626" />
            </Pressable>
          </View>
          <Pressable onPress={() => toggle(slot)} accessibilityRole="button" className="mt-3 self-start rounded-full bg-slate-100 px-3.5 py-2">
            <Text className="text-xs font-semibold text-slate-700">{slot.isActive ? "Turn off" : "Turn on"}</Text>
          </Pressable>
        </View>
      ))}

      <Text className="mb-3 mt-3 text-lg font-bold tracking-tight text-slate-950">{editingId ? "Edit slot" : "Add a slot"}</Text>
      <View className="mb-2 flex-row flex-wrap">
        {DAYS.map((d) => (
          <GoalChip key={d} label={DAY_LABEL[d]} selected={day === d} onPress={() => setDay(d)} />
        ))}
      </View>
      <TimeRow label="Start" value={start} options={timeOptions} onChange={setStart} />
      <TimeRow label="End" value={end} options={timeOptions} onChange={setEnd} />

      {error ? <Text className="mb-3 px-1 text-sm text-orange-600">{error}</Text> : null}
      <PrimaryButton title={editingId ? "Save changes" : "Add slot"} onPress={save} loading={isSaving} />
      {editingId ? (
        <Pressable onPress={resetForm} className="mt-2 items-center py-3" accessibilityRole="button">
          <Text className="text-sm font-semibold text-muted">Cancel editing</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

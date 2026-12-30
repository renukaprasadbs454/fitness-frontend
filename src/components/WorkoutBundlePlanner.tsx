import { useEffect, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { getWorkouts } from "@/services/workout.service";
import {
  assignWorkoutBundle, getWorkoutBundles, searchUsersToAssign,
  type CoachCustomAssignment, type UserLite, type WorkoutBundle, type WorkoutBundleEntry
} from "@/services/workoutAssignment.service";

type Props = { customWorkouts: CoachCustomAssignment[]; onClose: () => void };
type WorkoutChoice = Pick<WorkoutBundleEntry, "kind" | "workoutId" | "title">;
const WEEK_LENGTH = 7;
const MAX_WEEKS = 12;
const MAX_ENTRIES = 84;

function dateAtOffset(date: string, dayOffset: number) {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + dayOffset);
  return result;
}

function isDate(value: string) {
  const parsed = new Date(`${value}T12:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

function entryKey(entry: Pick<WorkoutBundleEntry, "kind" | "workoutId" | "dayOffset">) {
  return `${entry.kind}:${entry.workoutId}:${entry.dayOffset}`;
}

export function WorkoutBundlePlanner({ customWorkouts, onClose }: Props) {
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [week, setWeek] = useState(0);
  // Days of the open week (0 to 6) that a tapped workout is added to.
  const [days, setDays] = useState<number[]>([0]);
  const [weeks, setWeeks] = useState(1);
  const [entries, setEntries] = useState<WorkoutBundleEntry[]>([]);
  const [catalog, setCatalog] = useState<WorkoutChoice[]>([]);
  const [workoutSearch, setWorkoutSearch] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [matches, setMatches] = useState<UserLite[]>([]);
  const [recipients, setRecipients] = useState<UserLite[]>([]);
  const [history, setHistory] = useState<WorkoutBundle[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [reassigning, setReassigning] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [planMessage, setPlanMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const request = useRef<{ content: string; id: string } | null>(null);
  const submitting = useRef(false);
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      const first = await getWorkouts({ limit: 100 });
      const remaining = await Promise.all(Array.from({ length: Math.max(0, (first.meta?.totalPages ?? 1) - 1) }, (_, index) =>
        getWorkouts({ page: index + 2, limit: 100 })
      ));
      if (active) setCatalog([first, ...remaining].flatMap(({ items }) =>
        items.map(({ id, title: name }) => ({ kind: "PLAN", workoutId: id, title: name }))
      ));
    }
    loadCatalog().catch(() => { if (active) setLoadError("Workout library could not be loaded."); });
    getWorkoutBundles(1).then((result) => {
      if (active) {
        setHistory(result.items);
        setHasMore(result.hasMore);
      }
    }).catch(() => { if (active) setLoadError("Bundle history could not be loaded."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setMatches([]);
    const search = clientSearch.trim();
    if (!search) return;
    const timer = setTimeout(() => {
      searchUsersToAssign(search).then((users) => {
        if (active) setMatches(users.filter(({ role }) => role === "USER"));
      }).catch(() => { if (active) setMatches([]); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [clientSearch]);

  const dayLabel = (offset: number) => isDate(startDate)
    ? dateAtOffset(startDate, offset).toLocaleDateString(undefined, { weekday: "short", day: "numeric" }) : `Day ${offset + 1}`;
  const weekEntries = entries.filter((entry) => Math.floor(entry.dayOffset / WEEK_LENGTH) === week)
    .sort((a, b) => a.dayOffset - b.dayOffset);
  const choices: WorkoutChoice[] = [
    ...catalog,
    ...customWorkouts.map(({ id, title: name }): WorkoutChoice => ({ kind: "CUSTOM", workoutId: id, title: name }))
  ];
  const visibleChoices = choices.filter((choice) =>
    choice.title.toLowerCase().includes(workoutSearch.trim().toLowerCase())
  ).slice(0, 12);

  function addEntries(added: WorkoutBundleEntry[], duplicateMessage: string) {
    const planned = new Set(entries.map(entryKey));
    const fresh = added.filter((entry) => !planned.has(entryKey(entry)));
    const problem = !fresh.length ? duplicateMessage
      : entries.length + fresh.length > MAX_ENTRIES ? `A bundle can contain up to ${MAX_ENTRIES} workouts.` : "";
    setPlanMessage(problem);
    if (problem) return false;
    setEntries([...entries, ...fresh]);
    return true;
  }

  function addWorkout(choice: WorkoutChoice) {
    if (!days.length) return setPlanMessage("Choose at least one day first.");
    addEntries(days.map((day) => ({ ...choice, dayOffset: week * WEEK_LENGTH + day, timezoneOffset: 0 })),
      "That workout is already planned for these days.");
  }

  function copyWeek() {
    const copied = weekEntries.map((entry) => ({ ...entry, dayOffset: entry.dayOffset + WEEK_LENGTH }));
    if (!addEntries(copied, "The next week already has these workouts.")) return;
    setWeek(week + 1);
    setWeeks(Math.max(weeks, week + 2));
  }

  function loadDraft(bundle: WorkoutBundle, reassign: boolean) {
    setTitle(reassign ? bundle.title : `Copy of ${bundle.title}`.slice(0, 120));
    setStartDate(today());
    setWeeks(1 + Math.floor(Math.max(...bundle.entries.map((entry) => entry.dayOffset)) / WEEK_LENGTH));
    setWeek(0);
    setDays([0]);
    setPlanMessage("");
    setEntries(bundle.entries);
    setRecipients([]);
    setClientSearch("");
    setWorkoutSearch("");
    setReassigning(reassign);
    setReviewing(false);
    setMessage("");
    request.current = null;
    scroll.current?.scrollTo({ y: 0 });
  }

  async function loadMore() {
    setHistoryBusy(true);
    try {
      const next = await getWorkoutBundles(historyPage + 1);
      setHistory((previous) => [...previous, ...next.items.filter((item) => !previous.some(({ id }) => id === item.id))]);
      setHistoryPage(historyPage + 1);
      setHasMore(next.hasMore);
    } catch {
      setLoadError("More bundles could not be loaded.");
    } finally {
      setHistoryBusy(false);
    }
  }

  function review() {
    if (title.trim().length < 2 || !isDate(startDate) || !entries.length || !recipients.length) {
      setMessage("Enter a bundle name and valid start date, then add workouts and clients.");
      return;
    }
    if (entries.length * recipients.length > 300) {
      setMessage("Send at most 300 scheduled workouts at a time.");
      return;
    }
    setMessage("");
    setReviewing(true);
    scroll.current?.scrollTo({ y: 0 });
  }

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    const payload = {
      title: title.trim(), startDate, recipientIds: recipients.map(({ id }) => id),
      entries: entries.map((entry) => ({ ...entry, timezoneOffset: dateAtOffset(startDate, entry.dayOffset).getTimezoneOffset() }))
    };
    const content = JSON.stringify(payload);
    if (request.current?.content !== content) request.current = { content, id: randomUUID() };
    try {
      const saved = await assignWorkoutBundle({ ...payload, requestId: request.current.id });
      setHistory((previous) => [saved, ...previous.filter(({ id }) => id !== saved.id)]);
      setReviewing(false);
      setReassigning(false);
      setTitle("");
      setWeek(0);
      setDays([0]);
      setPlanMessage("");
      setWeeks(1);
      setEntries([]);
      setRecipients([]);
      setClientSearch("");
      setMessage(`Sent ${saved.entries.length} workout(s) to ${saved.recipientCount} client(s).`);
      request.current = null;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to send this bundle. Please try again.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView ref={scroll} className="flex-1" contentContainerClassName="gap-4 px-5 pb-8 pt-2" keyboardShouldPersistTaps="handled">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="text-3xl font-bold text-text">Workout bundles</Text>
        <Pressable disabled={saving} onPress={onClose}><Text className="font-semibold text-primary">Single workout</Text></Pressable>
      </View>
      {message ? <Text accessibilityLiveRegion="polite" className="text-sm text-text">{message}</Text> : null}
      {reviewing ? (
        <View className="gap-3 rounded-3xl bg-white p-5">
          <Text className="text-xl font-bold text-text">{title}</Text>
          <Text className="text-muted">{recipients.map(({ fullName }) => fullName).join(", ")}</Text>
          {[...entries].sort((a, b) => a.dayOffset - b.dayOffset).map((entry) => (
            <Text key={entryKey(entry)} className="text-text">
              {dateAtOffset(startDate, entry.dayOffset).toLocaleDateString()} · {entry.title}{entry.note ? ` · ${entry.note}` : ""}
            </Text>
          ))}
          <PrimaryButton title={reassigning ? "Reassign" : "Assign"} loading={saving} onPress={submit} />
          <Pressable disabled={saving} onPress={() => setReviewing(false)}><Text className="text-center font-semibold text-primary">Edit bundle</Text></Pressable>
        </View>
      ) : (
        <>
          <View className="rounded-3xl bg-white p-5">
            <InputField label="Bundle name" placeholder="e.g. Strength and mobility" value={title} onChangeText={setTitle} maxLength={120} />
            <InputField label="Start date" placeholder="YYYY-MM-DD" value={startDate} onChangeText={setStartDate} maxLength={10} />
            <View className="flex-row flex-wrap">
              {Array.from({ length: weeks }, (_, index) => (
                <GoalChip key={index} label={`Week ${index + 1}`} selected={index === week} onPress={() => setWeek(index)} />
              ))}
              {weeks < MAX_WEEKS ? <GoalChip label="+ Week" selected={false} onPress={() => { setWeek(weeks); setWeeks(weeks + 1); }} /> : null}
            </View>
            <View className="mb-1 mt-2 flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-text">Days (choose one or more)</Text>
              <Pressable onPress={() => setDays(days.length === WEEK_LENGTH ? [] : Array.from({ length: WEEK_LENGTH }, (_, day) => day))}>
                <Text className="font-semibold text-primary">{days.length === WEEK_LENGTH ? "Clear" : "Whole week"}</Text>
              </Pressable>
            </View>
            <View className="mb-2 flex-row flex-wrap">
              {Array.from({ length: WEEK_LENGTH }, (_, day) => (
                <GoalChip key={day} label={dayLabel(week * WEEK_LENGTH + day)} selected={days.includes(day)} onPress={() =>
                  setDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day])
                } />
              ))}
            </View>
            <InputField label="Find a workout" value={workoutSearch} onChangeText={setWorkoutSearch} placeholder="Search library or custom assignments" />
            {visibleChoices.map((choice) => (
              <Pressable key={`${choice.kind}:${choice.workoutId}`} accessibilityRole="button" onPress={() => addWorkout(choice)} className="mb-1 rounded-xl border border-border p-3">
                <Text className="text-text">+ {choice.title}{choice.kind === "CUSTOM" ? " · Custom" : ""}</Text>
              </Pressable>
            ))}
            {planMessage ? <Text accessibilityLiveRegion="polite" className="mt-2 text-sm text-orange-600">{planMessage}</Text> : null}
          </View>
          <View className="gap-2 rounded-3xl bg-white p-5">
            <Text className="text-lg font-bold text-text">Week {week + 1} plan</Text>
            {!weekEntries.length ? <Text className="text-sm text-muted">Choose days, then tap a workout above to add it.</Text> : null}
            {weekEntries.map((entry) => (
              <View key={entryKey(entry)} className="rounded-xl border border-border p-3">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 font-semibold text-text"><Text className="text-primary">{dayLabel(entry.dayOffset)}</Text>  {entry.title}</Text>
                  <Pressable onPress={() => setEntries((current) => current.filter((item) => entryKey(item) !== entryKey(entry)))}>
                    <Text className="font-semibold text-muted">Remove</Text>
                  </Pressable>
                </View>
                {entry.kind === "PLAN" ? <TextInput accessibilityLabel={`Note for ${entry.title}`} placeholder="Note for the client (optional)" placeholderTextColor="#94A3B8" value={entry.note ?? ""} maxLength={500}
                  className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-text" onChangeText={(note) =>
                    setEntries((current) => current.map((item) => entryKey(item) === entryKey(entry) ? { ...item, note } : item))
                  } /> : null}
              </View>
            ))}
            {weekEntries.length && week + 1 < MAX_WEEKS ? (
              <Pressable accessibilityRole="button" onPress={copyWeek} className="items-center rounded-xl bg-primary/10 p-3">
                <Text className="font-semibold text-primary">Copy week {week + 1} to week {week + 2}</Text>
              </Pressable>
            ) : null}
          </View>
          <View className="rounded-3xl bg-white p-5">
            <InputField label="Find clients" value={clientSearch} onChangeText={setClientSearch} placeholder="Name, username or email" />
            <View className="flex-row flex-wrap">
              {recipients.map((user) => <GoalChip key={user.id} selected label={`${user.fullName} ×`} onPress={() =>
                setRecipients((current) => current.filter(({ id }) => user.id !== id))
              } />)}
            </View>
            {matches.filter((user) => !recipients.some(({ id }) => user.id === id)).map((user) => (
              <Pressable key={user.id} disabled={recipients.length >= 20} className="mb-1 rounded-xl border border-border p-3" onPress={() =>
                setRecipients((current) => [...current, user])
              }>
                <Text className="text-text">+ {user.fullName} · {user.email}</Text>
              </Pressable>
            ))}
          </View>
          <PrimaryButton title="Review bundle" onPress={review} />
          {loadError ? <Text className="text-sm text-muted">{loadError}</Text> : null}
          {history.length > 0 ? (
            <View className="gap-3 rounded-3xl bg-white p-5">
              <Text className="text-xl font-bold text-text">Previously assigned bundles</Text>
              {history.map((bundle) => (
                <View key={bundle.id} className="gap-2 rounded-xl border border-border p-3">
                  <Text className="font-semibold text-text">{bundle.title}</Text>
                  <Text className="text-sm text-muted">{bundle.startDate} · {bundle.entries.length} workouts · {bundle.recipientCount} clients</Text>
                  <View className="flex-row gap-4">
                    <Pressable onPress={() => loadDraft(bundle, false)}><Text className="font-semibold text-primary">Copy</Text></Pressable>
                    <Pressable onPress={() => loadDraft(bundle, true)}><Text className="font-semibold text-primary">Reassign</Text></Pressable>
                  </View>
                </View>
              ))}
              {hasMore ? <PrimaryButton title="Load more bundles" loading={historyBusy} onPress={loadMore} /> : null}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

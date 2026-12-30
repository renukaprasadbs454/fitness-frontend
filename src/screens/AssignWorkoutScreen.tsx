import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { WorkoutImageField } from "@/components/WorkoutImageField";
import { WorkoutBundlePlanner } from "@/components/WorkoutBundlePlanner";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { assignCustomWorkoutToUser, assignWorkoutPlanToUser, copyCoachCustomAssignment, getMyCoachAssignments, searchUsersToAssign, updateCoachCustomAssignment, type CoachCustomAssignment, type CoachPlanAssignment, type UserLite } from "@/services/workoutAssignment.service";
import {
  getWorkouts,
  type CustomWorkoutExerciseInput,
  type WorkoutCategoryKey,
  type WorkoutDifficulty,
  type WorkoutPlan
} from "@/services/workout.service";

type Nav = NativeStackNavigationProp<RootStackParamList, "AssignWorkout">;

const CATEGORY_OPTIONS: WorkoutCategoryKey[] = ["WEIGHT_LOSS", "MUSCLE_GAIN", "STRENGTH", "CARDIO", "YOGA", "GENERAL_FITNESS"];
const DIFFICULTY_OPTIONS: WorkoutDifficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const RECURRENCE_OPTIONS = ["ONCE", "DAILY", "WEEKLY"] as const;

type ExerciseRow = { name: string; muscleGroup: string; sets: string; reps: string; imageUrl: string; equipment?: string; videoUrl?: string | null };

function emptyRow(): ExerciseRow {
  return { name: "", muscleGroup: "", sets: "", reps: "", imageUrl: "" };
}

export function AssignWorkoutScreen() {
  const navigation = useNavigation<Nav>();
  const formScroll = useRef<ScrollView>(null);

  // Recipient picker
  const [recipientSearch, setRecipientSearch] = useState("");
  const [matches, setMatches] = useState<UserLite[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<UserLite | null>(null);

  // Mode
  const [mode, setMode] = useState<"CATALOG" | "CUSTOM">("CATALOG");
  const [bundleMode, setBundleMode] = useState(false);

  // Catalog mode
  const [catalog, setCatalog] = useState<WorkoutPlan[]>([]);
  const [existingCustomAssignments, setExistingCustomAssignments] = useState<CoachCustomAssignment[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<string>();
  const [note, setNote] = useState("");

  // Custom mode
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploads, setUploads] = useState(0);
  const onUploading = (change: number) => setUploads((count) => count + change);
  const [durationMinutes, setDurationMinutes] = useState("");
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty>("BEGINNER");
  const [categoryKey, setCategoryKey] = useState<WorkoutCategoryKey>("GENERAL_FITNESS");
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyRow()]);
  const [scheduledDate, setScheduledDate] = useState(() => { const date = new Date(); date.setHours(12, 0, 0, 0); return date; });
  const [scheduleType, setScheduleType] = useState<"ONCE" | "DAILY" | "WEEKLY">("ONCE");
  const [scheduleDays, setScheduleDays] = useState<string[]>([]);
  const [editingCustomId, setEditingCustomId] = useState<string>();
  const [copyingCustomId, setCopyingCustomId] = useState<string>();
  const [planAssignments, setPlanAssignments] = useState<CoachPlanAssignment[]>([]);
  const [reassigning, setReassigning] = useState(false);

  const [formError, setFormError] = useState<string>();
  const [successMessage, setSuccessMessage] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([getWorkouts({ limit: 100 }), getMyCoachAssignments()])
        .then(([{ items }, assignments]) => {
          if (!cancelled) {
            setCatalog(items);
            setExistingCustomAssignments(assignments.customAssignments);
            setPlanAssignments(assignments.planAssignments);
          }
        })
        .catch(() => undefined)
        .finally(() => !cancelled && setIsLoadingCatalog(false));
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const runSearch = useCallback((text: string) => {
    setRecipientSearch(text);
    if (!text.trim()) {
      setMatches([]);
      return;
    }
    setIsSearching(true);
    searchUsersToAssign(text.trim())
      .then(setMatches)
      .catch(() => setMatches([]))
      .finally(() => setIsSearching(false));
  }, []);

  const updateRow = (index: number, patch: Partial<ExerciseRow>) => {
    setExercises((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addRow = () => setExercises((current) => [...current, emptyRow()]);

  const removeRow = (index: number) => {
    setExercises((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current));
  };

  const resetForm = () => {
    setSelectedRecipient(null);
    setRecipientSearch("");
    setMatches([]);
    setSelectedPlanId(undefined);
    setNote("");
    setTitle("");
    setDescription("");
    setImageUrl("");
    setDurationMinutes("");
    setDifficulty("BEGINNER");
    setCategoryKey("GENERAL_FITNESS");
    setExercises([emptyRow()]);
    setEditingCustomId(undefined);
    setCopyingCustomId(undefined);
    setReassigning(false);
    setScheduleType("ONCE");
    setScheduleDays([]);
  };

  const assignmentDate = scheduledDate.toISOString();
  const editCustom = (item: CoachCustomAssignment) => {
    setSelectedRecipient({ ...item.user, username: item.user.email.split("@")[0], role: "USER" });
    setRecipientSearch("");
    setMatches([]);
    setMode("CUSTOM");
    setTitle(item.title);
    setDescription(item.description ?? "");
    setImageUrl(item.imageUrl ?? "");
    setDurationMinutes(item.durationMinutes ? String(item.durationMinutes) : "");
    setDifficulty(item.difficulty ?? "BEGINNER");
    setCategoryKey(item.categoryKey ?? "GENERAL_FITNESS");
    setExercises(item.exercises.length ? item.exercises.map((row) => ({
      name: row.name, muscleGroup: row.muscleGroup ?? "", sets: row.sets ? String(row.sets) : "",
      reps: row.reps ? String(row.reps) : "", imageUrl: row.imageUrl ?? "",
      equipment: row.equipment ?? undefined, videoUrl: row.videoUrl
    })) : [emptyRow()]);
    setScheduleType(item.scheduleType ?? "ONCE");
    setScheduleDays(item.scheduleDays ?? []);
    if (item.scheduledAt) setScheduledDate(new Date(item.scheduledAt));
    setEditingCustomId(item.id);
    setCopyingCustomId(undefined);
    setReassigning(false);
    setSuccessMessage(undefined);
    setFormError(undefined);
    formScroll.current?.scrollTo({ y: 0 });
  };

  const reusePlan = (item: CoachPlanAssignment, reassign: boolean) => {
    resetForm();
    setMode("CATALOG");
    setSelectedPlanId(item.plan.id);
    setNote(item.note ?? "");
    setReassigning(reassign);
    if (reassign) setSelectedRecipient({ ...item.user, username: item.user.email.split("@")[0], role: "USER" });
    setFormError(undefined);
    setSuccessMessage("Choose the client and date for this copy. You can edit it before assigning.");
    formScroll.current?.scrollTo({ y: 0 });
  };

  const copyCustom = (item: CoachCustomAssignment, reassign: boolean) => {
    editCustom(item);
    setEditingCustomId(undefined);
    setCopyingCustomId(item.id);
    setReassigning(reassign);
    if (!reassign) setSelectedRecipient(null);
    setSuccessMessage("Choose the client and schedule for this copy. You can edit it before assigning.");
  };

  const refreshAssignments = () => {
    getMyCoachAssignments().then((assignments) => {
      setExistingCustomAssignments(assignments.customAssignments);
      setPlanAssignments(assignments.planAssignments);
    }).catch(() => undefined);
  };

  const handleAssign = async () => {
    setFormError(undefined);
    setSuccessMessage(undefined);

    if (!selectedRecipient) {
      setFormError("Pick who you're sending this workout to.");
      return;
    }

    if (mode === "CATALOG") {
      if (!selectedPlanId) {
        setFormError("Choose a workout from the library.");
        return;
      }

      setIsSaving(true);
      try {
        await assignWorkoutPlanToUser(selectedRecipient.id, { planId: selectedPlanId, note: note.trim() || undefined, scheduledAt: assignmentDate });
        setSuccessMessage(`Sent to ${selectedRecipient.fullName}.`);
        refreshAssignments();
        resetForm();
      } catch {
        setFormError("Unable to assign this workout. Please try again.");
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (!title.trim()) {
      setFormError("Give the workout a title.");
      return;
    }

    const validExercises = exercises.filter((row) => row.name.trim());
    if (validExercises.length === 0 && !copyingCustomId) {
      setFormError("Add at least one exercise.");
      return;
    }

    setIsSaving(true);
    try {
      const exercisePayload: CustomWorkoutExerciseInput[] = validExercises.map((row) => ({
        name: row.name.trim(),
        muscleGroup: row.muscleGroup.trim() || undefined,
        imageUrl: row.imageUrl.trim() || null,
        equipment: row.equipment,
        videoUrl: row.videoUrl,
        sets: row.sets.trim() ? Number(row.sets) : undefined,
        reps: row.reps.trim() ? Number(row.reps) : undefined
      }));

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        durationMinutes: durationMinutes.trim() ? Number(durationMinutes) : undefined,
        difficulty,
        categoryKey,
        imageUrl: imageUrl.trim() || null,
        scheduledAt: assignmentDate,
        scheduleType,
        scheduleDays: scheduleType === "WEEKLY" ? scheduleDays : [],
        exercises: exercisePayload.length ? exercisePayload : undefined
      };
      if (scheduleType === "WEEKLY" && scheduleDays.length === 0) {
        setFormError("Choose at least one weekday for a weekly workout.");
        setIsSaving(false);
        return;
      }
      if (editingCustomId) {
        await updateCoachCustomAssignment(editingCustomId, payload);
        setSuccessMessage(`Updated for ${selectedRecipient.fullName}.`);
      } else if (copyingCustomId) {
        await copyCoachCustomAssignment(copyingCustomId, {
          ...payload,
          description: description.trim() || null,
          durationMinutes: durationMinutes.trim() ? Number(durationMinutes) : null,
          userId: selectedRecipient.id
        });
        setSuccessMessage(`Copied and assigned to ${selectedRecipient.fullName}.`);
      } else {
        await assignCustomWorkoutToUser(selectedRecipient.id, payload);
        setSuccessMessage(`Sent to ${selectedRecipient.fullName}.`);
      }
      refreshAssignments();
      resetForm();
    } catch {
      setFormError("Unable to assign this workout. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (bundleMode) {
    return (
      <SafeAreaView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} edges={["top", "left", "right"]}>
        <WorkoutBundlePlanner customWorkouts={existingCustomAssignments} onClose={() => setBundleMode(false)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView ref={formScroll} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-5 pt-2" keyboardShouldPersistTaps="handled">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Assign Workout</Text>
        <View className="mb-5 mt-2">
          <GoalChip label="Plan a workout bundle" selected={false} onPress={() => setBundleMode(true)} />
        </View>

        <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-[22px] font-bold tracking-tight text-slate-950">Send To</Text>

          {selectedRecipient ? (
            <View className="mb-2 flex-row items-center justify-between rounded-[20px] border border-primary bg-primary/5 px-4 py-3.5">
              <View>
                <Text className="text-base font-semibold text-text">{selectedRecipient.fullName}</Text>
                <Text className="text-sm text-muted">{`@${selectedRecipient.username} · ${selectedRecipient.email}`}</Text>
              </View>
              <Pressable onPress={() => setSelectedRecipient(null)} hitSlop={8}>
                <MaterialCommunityIcons name="close-circle" size={22} color="#94A3B8" />
              </Pressable>
            </View>
          ) : (
            <>
              <InputField label="Search" placeholder="Name, username or email" value={recipientSearch} onChangeText={runSearch} autoCapitalize="none" />
              {isSearching ? <ActivityIndicator color="#2563EB" /> : null}
              {matches.map((user) => (
                <Pressable
                  key={user.id}
                  onPress={() => setSelectedRecipient(user)}
                  className="mb-2 rounded-[20px] border border-border bg-white px-4 py-3.5"
                >
                  <Text className="text-base font-semibold text-text">{user.fullName}</Text>
                  <Text className="text-sm text-muted">{`@${user.username} · ${user.email}`}</Text>
                </Pressable>
              ))}
              {!isSearching && recipientSearch.trim() && matches.length === 0 ? (
                <Text className="px-2 text-sm text-muted">No matching users.</Text>
              ) : null}
            </>
          )}
        </View>

        <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-4 text-[22px] font-bold tracking-tight text-slate-950">Workout Source</Text>
          <View className="mb-2 flex-row flex-wrap">
            <GoalChip label="From Library" selected={mode === "CATALOG"} onPress={() => setMode("CATALOG")} />
            <GoalChip label="Build Custom" selected={mode === "CUSTOM"} onPress={() => setMode("CUSTOM")} />
          </View>

          {mode === "CATALOG" ? (
            <View className="mt-3">
              {isLoadingCatalog ? <ActivityIndicator color="#2563EB" /> : null}
              {catalog.map((plan) => (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedPlanId(plan.id)}
                  className={`mb-2 rounded-[20px] border px-4 py-3.5 ${selectedPlanId === plan.id ? "border-primary bg-primary/5" : "border-border bg-white"}`}
                >
                  <Text className="text-base font-semibold text-text">{plan.title}</Text>
                  <Text className="text-sm text-muted">{plan.category.replace(/_/g, " ")} • {plan.duration} • {plan.difficulty}</Text>
                </Pressable>
              ))}
              <InputField label="Note (optional)" placeholder="Anything they should know" value={note} onChangeText={setNote} multiline />
            </View>
          ) : (
            <View className="mt-3">
              <InputField label="Title" placeholder="e.g. Push Day" value={title} onChangeText={setTitle} />
              <WorkoutImageField label="Workout image" value={imageUrl} onChange={setImageUrl} onUploading={onUploading} disabled={isSaving} />
              <InputField label="Description" placeholder="Optional notes" value={description} onChangeText={setDescription} multiline />
              <InputField label="Duration (minutes)" placeholder="e.g. 45" value={durationMinutes} onChangeText={setDurationMinutes} keyboardType="numeric" />

              <Text className="mb-4 mt-2 text-lg font-bold tracking-tight text-slate-950">Difficulty</Text>
              <View className="mb-4 flex-row flex-wrap">
                {DIFFICULTY_OPTIONS.map((option) => (
                  <GoalChip key={option} label={option} selected={difficulty === option} onPress={() => setDifficulty(option)} />
                ))}
              </View>

              <Text className="mb-4 mt-2 text-lg font-bold tracking-tight text-slate-950">Category</Text>
              <View className="mb-2 flex-row flex-wrap">
                {CATEGORY_OPTIONS.map((option) => (
                  <GoalChip key={option} label={option.replace(/_/g, " ")} selected={categoryKey === option} onPress={() => setCategoryKey(option)} />
                ))}
              </View>

              <View className="mb-2 mt-4 flex-row items-center justify-between">
                <Text className="text-lg font-bold tracking-tight text-slate-950">Exercises</Text>
                <Pressable onPress={addRow} className="flex-row items-center rounded-full bg-primary/10 px-4 py-2">
                  <MaterialCommunityIcons name="plus" size={18} color="#2563EB" />
                  <Text className="ml-1 text-sm font-semibold text-primary">Add</Text>
                </Pressable>
              </View>

              {exercises.map((row, index) => (
                <View key={index} className="mb-4 rounded-[24px] border border-border p-4">
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-sm font-semibold uppercase tracking-[1.2px] text-slate-500">Exercise {index + 1}</Text>
                    {exercises.length > 1 && uploads === 0 ? (
                      <Pressable onPress={() => removeRow(index)} hitSlop={8}>
                        <MaterialCommunityIcons name="trash-can-outline" size={18} color="#F97316" />
                      </Pressable>
                    ) : null}
                  </View>
                  <InputField label="Name" placeholder="e.g. Bench Press" value={row.name} onChangeText={(text) => updateRow(index, { name: text })} />
                  <InputField label="Muscle Group" placeholder="e.g. Chest" value={row.muscleGroup} onChangeText={(text) => updateRow(index, { muscleGroup: text })} />
                  <WorkoutImageField label="Exercise image" value={row.imageUrl} onChange={(value) => updateRow(index, { imageUrl: value })} onUploading={onUploading} disabled={isSaving} />
                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <InputField label="Sets" placeholder="3" value={row.sets} onChangeText={(text) => updateRow(index, { sets: text })} keyboardType="numeric" />
                    </View>
                    <View className="flex-1">
                      <InputField label="Reps" placeholder="12" value={row.reps} onChangeText={(text) => updateRow(index, { reps: text })} keyboardType="numeric" />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View className="mt-5 rounded-[24px] border border-border bg-slate-50 p-4">
            <Text className="mb-2 text-lg font-bold text-slate-950">Workout schedule</Text>
            <Text className="mb-3 text-sm leading-5 text-muted">Choose a start date and whether this routine repeats.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="pb-2">
              {Array.from({ length: 21 }, (_, index) => {
                const day = new Date();
                day.setHours(12, 0, 0, 0);
                day.setDate(day.getDate() + index);
                const selected = day.toDateString() === scheduledDate.toDateString();
                return <Pressable key={day.toISOString()} onPress={() => setScheduledDate(day)} className={`mr-2 min-w-[67px] items-center rounded-2xl border px-3 py-2.5 ${selected ? "border-primary bg-primary" : "border-border bg-white"}`}>
                  <Text className={`text-xs font-semibold ${selected ? "text-blue-100" : "text-muted"}`}>{index === 0 ? "Today" : day.toLocaleDateString(undefined, { weekday: "short" })}</Text>
                  <Text className={`mt-1 font-bold ${selected ? "text-white" : "text-text"}`}>{day.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</Text>
                </Pressable>;
              })}
            </ScrollView>
            <View className="mt-2 flex-row flex-wrap">
              {RECURRENCE_OPTIONS.map((option) => <GoalChip key={option} label={option === "ONCE" ? "One day" : option === "DAILY" ? "Every day" : "Weekly"} selected={scheduleType === option} onPress={() => setScheduleType(option)} />)}
            </View>
            {scheduleType === "WEEKLY" ? <View className="mt-1 flex-row flex-wrap">
              {WEEKDAYS.map((day) => <GoalChip key={day} label={day.slice(0, 3)} selected={scheduleDays.includes(day)} onPress={() => setScheduleDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day])} />)}
            </View> : null}
          </View>

          {formError ? <Text className="mb-4 px-2 text-sm text-orange-500">{formError}</Text> : null}
          {successMessage ? <Text className="mb-4 px-2 text-sm text-emerald-600">{successMessage}</Text> : null}
          {editingCustomId || copyingCustomId ? <Pressable onPress={resetForm} className="mt-3 items-center py-2"><Text className="text-sm font-semibold text-muted">Cancel {editingCustomId ? "editing" : "copy"}</Text></Pressable> : null}
        </View>

        {existingCustomAssignments.length > 0 ? <View className="mt-6 rounded-[28px] bg-white p-5">
          <Text className="mb-3 text-xl font-bold text-slate-950">Custom workouts you assigned</Text>
          {existingCustomAssignments.map((item) => <View key={item.id} className="mb-3 rounded-[20px] border border-border p-4">
            <Text className="font-bold text-text">{item.title}</Text>
            <Text className="mt-1 text-sm text-muted">For {item.user.fullName} · {item.scheduleType === "WEEKLY" ? `Weekly: ${(item.scheduleDays ?? []).map((day) => day.slice(0, 3)).join(", ")}` : item.scheduleType === "DAILY" ? "Every day" : item.scheduledAt ? new Date(item.scheduledAt).toLocaleDateString() : "Unscheduled"}</Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable disabled={uploads > 0 || isSaving} onPress={() => editCustom(item)} className="rounded-xl bg-slate-100 px-4 py-2"><Text className="font-semibold text-primary">Edit</Text></Pressable>
              <Pressable disabled={uploads > 0 || isSaving} onPress={() => copyCustom(item, false)} className="rounded-xl bg-primary/10 px-4 py-2"><Text className="font-semibold text-primary">Copy</Text></Pressable>
              <Pressable disabled={uploads > 0 || isSaving} onPress={() => copyCustom(item, true)} className="rounded-xl bg-primary/10 px-4 py-2"><Text className="font-semibold text-primary">Reassign</Text></Pressable>
            </View>
          </View>)}
        </View> : null}

        {planAssignments.length > 0 ? <View className="mt-6 rounded-[28px] bg-white p-5">
          <Text className="mb-3 text-xl font-bold text-slate-950">Library workouts you assigned</Text>
          {planAssignments.map((item) => <View key={item.id} className="mb-3 rounded-[20px] border border-border p-4">
            <Text className="font-bold text-text">{item.plan.title}</Text>
            <Text className="mt-1 text-sm text-muted">For {item.user.fullName}{item.scheduledAt ? ` · ${new Date(item.scheduledAt).toLocaleDateString()}` : ""}{item.note ? ` · ${item.note}` : ""}</Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable disabled={isSaving} onPress={() => reusePlan(item, false)} className="rounded-xl bg-primary/10 px-4 py-2"><Text className="font-semibold text-primary">Copy</Text></Pressable>
              <Pressable disabled={isSaving} onPress={() => reusePlan(item, true)} className="rounded-xl bg-primary/10 px-4 py-2"><Text className="font-semibold text-primary">Reassign</Text></Pressable>
            </View>
          </View>)}
        </View> : null}
      </ScrollView>
      <View className="border-t border-border bg-white px-5 pb-3 pt-3">
        {mode === "CUSTOM" ? <Pressable onPress={addRow} className="mb-2 flex-row items-center justify-center rounded-2xl border border-primary/30 bg-primary/5 py-3">
          <MaterialCommunityIcons name="plus" size={18} color="#2563EB" />
          <Text className="ml-2 font-semibold text-primary">Add exercise</Text>
        </Pressable> : null}
        <PrimaryButton title={editingCustomId ? "Save workout changes" : reassigning ? "Reassign" : "Assign Workout"} onPress={handleAssign} loading={isSaving} disabled={uploads > 0} />
      </View>
    </SafeAreaView>
  );
}

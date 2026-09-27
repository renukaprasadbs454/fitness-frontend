import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { assignCustomWorkoutToUser, assignWorkoutPlanToUser, searchUsersToAssign, type UserLite } from "@/services/workoutAssignment.service";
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

type ExerciseRow = { name: string; muscleGroup: string; sets: string; reps: string };

function emptyRow(): ExerciseRow {
  return { name: "", muscleGroup: "", sets: "", reps: "" };
}

export function AssignWorkoutScreen() {
  const navigation = useNavigation<Nav>();

  // Recipient picker
  const [recipientSearch, setRecipientSearch] = useState("");
  const [matches, setMatches] = useState<UserLite[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<UserLite | null>(null);

  // Mode
  const [mode, setMode] = useState<"CATALOG" | "CUSTOM">("CATALOG");

  // Catalog mode
  const [catalog, setCatalog] = useState<WorkoutPlan[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<string>();
  const [note, setNote] = useState("");

  // Custom mode
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty>("BEGINNER");
  const [categoryKey, setCategoryKey] = useState<WorkoutCategoryKey>("GENERAL_FITNESS");
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyRow()]);

  const [formError, setFormError] = useState<string>();
  const [successMessage, setSuccessMessage] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getWorkouts({ limit: 100 })
        .then(({ items }) => !cancelled && setCatalog(items))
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
    setDurationMinutes("");
    setDifficulty("BEGINNER");
    setCategoryKey("GENERAL_FITNESS");
    setExercises([emptyRow()]);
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
        await assignWorkoutPlanToUser(selectedRecipient.id, { planId: selectedPlanId, note: note.trim() || undefined });
        setSuccessMessage(`Sent to ${selectedRecipient.fullName}.`);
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
    if (validExercises.length === 0) {
      setFormError("Add at least one exercise.");
      return;
    }

    setIsSaving(true);
    try {
      const exercisePayload: CustomWorkoutExerciseInput[] = validExercises.map((row) => ({
        name: row.name.trim(),
        muscleGroup: row.muscleGroup.trim() || undefined,
        sets: row.sets.trim() ? Number(row.sets) : undefined,
        reps: row.reps.trim() ? Number(row.reps) : undefined
      }));

      await assignCustomWorkoutToUser(selectedRecipient.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        durationMinutes: durationMinutes.trim() ? Number(durationMinutes) : undefined,
        difficulty,
        categoryKey,
        exercises: exercisePayload
      });
      setSuccessMessage(`Sent to ${selectedRecipient.fullName}.`);
      resetForm();
    } catch {
      setFormError("Unable to assign this workout. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Assign Workout</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Pick someone, then send them a workout from the library or build one for them.</Text>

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
                    {exercises.length > 1 ? (
                      <Pressable onPress={() => removeRow(index)} hitSlop={8}>
                        <MaterialCommunityIcons name="trash-can-outline" size={18} color="#F97316" />
                      </Pressable>
                    ) : null}
                  </View>
                  <InputField label="Name" placeholder="e.g. Bench Press" value={row.name} onChangeText={(text) => updateRow(index, { name: text })} />
                  <InputField label="Muscle Group" placeholder="e.g. Chest" value={row.muscleGroup} onChangeText={(text) => updateRow(index, { muscleGroup: text })} />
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

          {formError ? <Text className="mb-4 px-2 text-sm text-orange-500">{formError}</Text> : null}
          {successMessage ? <Text className="mb-4 px-2 text-sm text-emerald-600">{successMessage}</Text> : null}
          <PrimaryButton title="Assign Workout" onPress={handleAssign} loading={isSaving} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { WorkoutImageField } from "@/components/WorkoutImageField";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import {
  createCustomWorkout,
  type CustomWorkoutExerciseInput,
  type WorkoutCategoryKey,
  type WorkoutDifficulty
} from "@/services/workout.service";

type Nav = NativeStackNavigationProp<RootStackParamList, "CreateCustomWorkout">;

const CATEGORY_OPTIONS: WorkoutCategoryKey[] = ["WEIGHT_LOSS", "MUSCLE_GAIN", "STRENGTH", "CARDIO", "YOGA", "GENERAL_FITNESS"];
const DIFFICULTY_OPTIONS: WorkoutDifficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

type ExerciseRow = { name: string; muscleGroup: string; sets: string; reps: string; imageUrl: string };

function emptyRow(): ExerciseRow {
  return { name: "", muscleGroup: "", sets: "", reps: "", imageUrl: "" };
}

export function CreateCustomWorkoutScreen() {
  const navigation = useNavigation<Nav>();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty>("BEGINNER");
  const [categoryKey, setCategoryKey] = useState<WorkoutCategoryKey>("GENERAL_FITNESS");
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyRow()]);
  const [formError, setFormError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploads, setUploads] = useState(0);
  const onUploading = (change: number) => setUploads((count) => count + change);

  const updateRow = (index: number, patch: Partial<ExerciseRow>) => {
    setExercises((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addRow = () => setExercises((current) => [...current, emptyRow()]);

  const removeRow = (index: number) => {
    setExercises((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current));
  };

  const handleSave = async () => {
    setFormError(undefined);

    if (!title.trim()) {
      setFormError("Give your workout a title.");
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
        imageUrl: row.imageUrl.trim() || null,
        sets: row.sets.trim() ? Number(row.sets) : undefined,
        reps: row.reps.trim() ? Number(row.reps) : undefined
      }));

      await createCustomWorkout({
        title: title.trim(),
        description: description.trim() || undefined,
        durationMinutes: durationMinutes.trim() ? Number(durationMinutes) : undefined,
        difficulty,
        categoryKey,
        imageUrl: imageUrl.trim() || null,
        exercises: exercisePayload
      });

      navigation.goBack();
    } catch {
      setFormError("Unable to save your workout. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-5 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">New Custom Workout</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Build your own routine — give it a name, pick a focus, and list the exercises.</Text>

        <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <InputField label="Title" placeholder="e.g. Push Day" value={title} onChangeText={setTitle} />
          <WorkoutImageField label="Workout image" value={imageUrl} onChange={setImageUrl} onUploading={onUploading} disabled={isSaving} />
          <InputField
            label="Description"
            placeholder="Optional notes about this workout"
            value={description}
            onChangeText={setDescription}
            multiline
          />
          <InputField
            label="Duration (minutes)"
            placeholder="e.g. 45"
            value={durationMinutes}
            onChangeText={setDurationMinutes}
            keyboardType="numeric"
          />

          <Text className="mb-4 mt-2 text-[22px] font-bold tracking-tight text-slate-950">Difficulty</Text>
          <View className="mb-4 flex-row flex-wrap">
            {DIFFICULTY_OPTIONS.map((option) => (
              <GoalChip key={option} label={option} selected={difficulty === option} onPress={() => setDifficulty(option)} />
            ))}
          </View>

          <Text className="mb-4 mt-2 text-[22px] font-bold tracking-tight text-slate-950">Category</Text>
          <View className="mb-2 flex-row flex-wrap">
            {CATEGORY_OPTIONS.map((option) => (
              <GoalChip key={option} label={option.replace(/_/g, " ")} selected={categoryKey === option} onPress={() => setCategoryKey(option)} />
            ))}
          </View>
        </View>

        <View className="mt-5 rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-[22px] font-bold tracking-tight text-slate-950">Exercises</Text>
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
      </ScrollView>
      <View className="border-t border-border bg-white px-5 pb-3 pt-3">
        <Pressable onPress={addRow} className="mb-2 flex-row items-center justify-center rounded-2xl border border-primary/30 bg-primary/5 py-3">
          <MaterialCommunityIcons name="plus" size={18} color="#2563EB" />
          <Text className="ml-2 font-semibold text-primary">Add exercise</Text>
        </Pressable>
        {formError ? <Text className="mb-2 text-center text-sm text-orange-500">{formError}</Text> : null}
        <PrimaryButton title="Save Workout" onPress={handleSave} loading={isSaving} disabled={uploads > 0} />
      </View>
    </SafeAreaView>
  );
}

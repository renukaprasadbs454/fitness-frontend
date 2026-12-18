import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Image, Linking, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { completeAssignedCustomWorkout, deleteCustomWorkout, getCustomWorkoutById, type CustomWorkout, type CustomWorkoutExercise } from "@/services/workout.service";
import { confirmAction, notify } from "@/utils/alerts";
import { getWorkoutImage } from "@/utils/workoutImages";
import { resolveMediaUrl } from "@/services/apiClient";
import { getExerciseIcon } from "@/utils/exerciseIcons";
import { clearWorkoutSession, readWorkoutSession, saveWorkoutSession } from "@/services/workoutSessionStorage";

type Nav = NativeStackNavigationProp<RootStackParamList, "CustomWorkoutDetails">;
type Route = RouteProp<RootStackParamList, "CustomWorkoutDetails">;

function titleCase(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function getExerciseVideoUrl(exercise: CustomWorkoutExercise): string | undefined {
  return exercise.videoUrl || undefined;
}

function formatElapsed(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return `${hours ? `${String(hours).padStart(2, "0")}:` : ""}${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export function CustomWorkoutDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const [workout, setWorkout] = useState<CustomWorkout | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<CustomWorkoutExercise>();
  const [sessionActive, setSessionActive] = useState(false);
  const [startedAt, setStartedAt] = useState<number>();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      getCustomWorkoutById(params.customWorkoutId)
        .then(async (data) => {
          if (cancelled) return;
          setWorkout(data);
          if (data.completedAt) {
            await clearWorkoutSession(data.id);
            return;
          }
          const saved = await readWorkoutSession(data.id);
          if (cancelled || !saved) return;
          setStartedAt(saved.startedAt);
          setElapsedSeconds(Math.max(0, Math.floor((Date.now() - saved.startedAt) / 1000)));
          setCompletedExercises(saved.completedExercises ?? {});
          setSessionActive(true);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [params.customWorkoutId])
  );

  useEffect(() => {
    if (sessionActive && startedAt) {
      intervalRef.current = setInterval(() => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
      void saveWorkoutSession(params.customWorkoutId, { startedAt, completedReps: {}, completedExercises });
    }
    return () => clearInterval(intervalRef.current);
  }, [sessionActive, startedAt, completedExercises, params.customWorkoutId]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && startedAt) setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    });
    return () => subscription.remove();
  }, [startedAt]);

  const handleDelete = () => {
    confirmAction(
      "Delete workout?",
      "This can't be undone.",
      async () => {
        setIsDeleting(true);
        try {
          await deleteCustomWorkout(params.customWorkoutId);
          navigation.goBack();
        } catch {
          notify("Unable to delete workout", "Please try again.");
        } finally {
          setIsDeleting(false);
        }
      },
      "Delete"
    );
  };

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      setWorkout(await completeAssignedCustomWorkout(params.customWorkoutId));
      clearInterval(intervalRef.current);
      await clearWorkoutSession(params.customWorkoutId);
      setStartedAt(undefined);
      setSessionActive(false);
      notify("Workout completed", "Your weekly progress has been updated.");
    } catch {
      notify("Unable to complete workout", "Please try again.");
    } finally {
      setIsCompleting(false);
    }
  };

  const handleStart = () => {
    const start = Date.now();
    setStartedAt(start);
    setElapsedSeconds(0);
    setCompletedExercises({});
    setSessionActive(true);
    void saveWorkoutSession(params.customWorkoutId, { startedAt: start, completedReps: {}, completedExercises: {} });
  };

  const toggleExercise = (exerciseId: string) => {
    setCompletedExercises((current) => {
      const next = { ...current, [exerciseId]: !current[exerciseId] };
      if (startedAt) void saveWorkoutSession(params.customWorkoutId, { startedAt, completedReps: {}, completedExercises: next });
      return next;
    });
  };

  if (isLoading || !workout) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#2563EB" />
      </SafeAreaView>
    );
  }

  const heroImage = getWorkoutImage(workout.categoryKey ?? "CUSTOM") ?? getWorkoutImage("CUSTOM")!;
  const coverUrl = resolveMediaUrl(workout.imageUrl);
  const difficultyLabel = workout.difficulty ? titleCase(workout.difficulty) : undefined;
  const categoryLabel = workout.categoryKey ? workout.categoryKey.replace(/_/g, " ") : undefined;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="pb-16 pt-2">
        {/* ── HERO ──────────────────────────────────────────── */}
        <View
          className="mx-5 mb-6 h-64 items-center justify-center overflow-hidden rounded-[34px] border border-slate-100 p-6 shadow-card shadow-slate-900/10"
          style={{ backgroundColor: workout.accentColor || heroImage.lightBg }}
        >
          <Image source={coverUrl ? { uri: coverUrl } : heroImage.image} style={{ width: "85%", height: "85%" }} resizeMode={coverUrl ? "cover" : "contain"} />
          {difficultyLabel ? (
            <View className="absolute left-6 top-6 rounded-full bg-white/95 px-4 py-2 shadow-sm border border-slate-200/60">
              <Text className="text-sm font-bold uppercase tracking-[1.2px] text-primary">{difficultyLabel}</Text>
            </View>
          ) : null}
        </View>

        <View className="px-5">
          <Text className="text-3xl font-bold tracking-tight text-text">{workout.title}</Text>
          {workout.description ? <Text className="mt-3 text-sm leading-6 text-muted">{workout.description}</Text> : null}
          {workout.videoUrl ? (
            <Pressable onPress={() => Linking.openURL(workout.videoUrl!)} className="mt-4 flex-row items-center justify-center rounded-[18px] px-4 py-3" style={{ backgroundColor: workout.accentColor || "#2563EB" }}>
              <MaterialCommunityIcons name="play-circle" size={20} color="#ffffff" />
              <Text className="ml-2 text-sm font-bold text-white">Watch workout video</Text>
            </Pressable>
          ) : null}

          {/* ── STAT CHIPS ────────────────────────────────────── */}
          <View className="my-6 flex-row flex-wrap gap-3">
            {workout.durationMinutes ? (
              <View className="rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Duration</Text>
                <Text className="mt-1 font-semibold text-slate-900">{workout.durationMinutes} min</Text>
              </View>
            ) : null}
            {difficultyLabel ? (
              <View className="rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Difficulty</Text>
                <Text className="mt-1 font-semibold text-slate-900">{difficultyLabel}</Text>
              </View>
            ) : null}
            {categoryLabel ? (
              <View className="rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Focus</Text>
                <Text className="mt-1 font-semibold text-slate-900">{categoryLabel}</Text>
              </View>
            ) : null}
          </View>

          {/* ── EXERCISES ─────────────────────────────────────── */}
          {workout.assignedBy && sessionActive ? (
            <View className="mb-5 items-center rounded-[24px] bg-white p-5 shadow-soft shadow-slate-900/5">
              <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted">Elapsed time</Text>
              <Text className="mt-1 text-4xl font-bold tracking-tight text-text">{formatElapsed(elapsedSeconds)}</Text>
              <Text className="mt-2 text-sm text-muted">{Object.values(completedExercises).filter(Boolean).length} of {workout.exercises.length} exercises done</Text>
            </View>
          ) : null}
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-xl font-semibold text-slate-900">Exercises</Text>
            <Text className="text-sm text-muted">{workout.exercises.length} total</Text>
          </View>

          {workout.exercises.map((exercise) => {
            const iconConfig = getExerciseIcon(exercise, workout.categoryKey);

            return (
              <Pressable
                key={exercise.id}
                onPress={() => setPreviewExercise(exercise)}
                className="mb-3 flex-row items-center justify-between rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5"
              >
                <View className="flex-1 flex-row items-center pr-3">
                  <View className="mr-3 h-11 w-11 items-center justify-center rounded-[16px]" style={{ backgroundColor: iconConfig.bg }}>
                    <MaterialCommunityIcons name={iconConfig.icon} size={20} color={iconConfig.color} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-slate-800">{exercise.name}</Text>
                    {exercise.sets || exercise.reps ? (
                      <Text className="mt-1 text-xs text-muted">{exercise.sets ?? "-"} sets × {exercise.reps ?? "-"} reps</Text>
                    ) : null}
                  </View>
                </View>
                {workout.assignedBy && sessionActive ? (
                  <Pressable onPress={() => toggleExercise(exercise.id)} hitSlop={10}>
                    <MaterialCommunityIcons name={completedExercises[exercise.id] ? "check-circle" : "checkbox-blank-circle-outline"} size={26} color={completedExercises[exercise.id] ? "#22C55E" : "#94A3B8"} />
                  </Pressable>
                ) : <MaterialCommunityIcons name="chevron-right" size={22} color="#CBD5E1" />}
              </Pressable>
            );
          })}

          {workout.assignedBy ? (
            <View className="mt-6">
              {workout.completedAt ? (
                <PrimaryButton title="Workout Completed" onPress={() => undefined} disabled />
              ) : sessionActive ? (
                <PrimaryButton title="Finish Workout" onPress={handleComplete} loading={isCompleting} />
              ) : (
                <PrimaryButton title="Start Workout" onPress={handleStart} />
              )}
            </View>
          ) : null}
          <View className="mt-3">
            <PrimaryButton title="Delete Workout" onPress={handleDelete} loading={isDeleting} />
          </View>
        </View>
      </ScrollView>

      {/* ── EXERCISE PREVIEW MODAL ───────────────────────── */}
      <Modal visible={!!previewExercise} transparent animationType="slide" onRequestClose={() => setPreviewExercise(undefined)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setPreviewExercise(undefined)}>
          {previewExercise ? (
            <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
              <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />

              {previewExercise.imageUrl ? (
                <Image source={{ uri: resolveMediaUrl(previewExercise.imageUrl) }} className="mb-5 h-40 w-full rounded-[24px]" resizeMode="cover" />
              ) : (() => {
                const iconConfig = getExerciseIcon(previewExercise, workout.categoryKey);

                return (
                  <View className="mb-5 h-40 items-center justify-center overflow-hidden rounded-[24px]" style={{ backgroundColor: heroImage.lightBg }}>
                    <Image source={heroImage.image} style={{ width: "70%", height: "70%" }} resizeMode="contain" />
                    <View className="absolute right-5 top-5 h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: iconConfig.bg }}>
                      <MaterialCommunityIcons name={iconConfig.icon} size={22} color={iconConfig.color} />
                    </View>
                  </View>
                );
              })()}

              <Text className="text-2xl font-bold tracking-tight text-text">{previewExercise.name}</Text>
              {previewExercise.muscleGroup ? <Text className="mt-1 text-sm text-muted">{previewExercise.muscleGroup}</Text> : null}

              <View className="mt-4 flex-row flex-wrap">
                {previewExercise.sets ? (
                  <View className="mb-3 mr-3 rounded-[18px] bg-slate-50 px-4 py-3">
                    <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Sets</Text>
                    <Text className="mt-1 font-semibold text-slate-900">{previewExercise.sets}</Text>
                  </View>
                ) : null}
                {previewExercise.reps ? (
                  <View className="mb-3 mr-3 rounded-[18px] bg-slate-50 px-4 py-3">
                    <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Reps</Text>
                    <Text className="mt-1 font-semibold text-slate-900">{previewExercise.reps}</Text>
                  </View>
                ) : null}
                {previewExercise.equipment ? (
                  <View className="mb-3 rounded-[18px] bg-slate-50 px-4 py-3">
                    <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Equipment</Text>
                    <Text className="mt-1 font-semibold text-slate-900">{previewExercise.equipment}</Text>
                  </View>
                ) : null}
              </View>

              {getExerciseVideoUrl(previewExercise) ? <Pressable
                onPress={() => { const url = getExerciseVideoUrl(previewExercise); if (url) void Linking.openURL(url); }}
                className="mt-2 flex-row items-center justify-center rounded-[20px] bg-red-600 px-5 py-4 active:opacity-90"
              >
                <MaterialCommunityIcons name="youtube" size={20} color="#ffffff" />
                <Text className="ml-2 text-sm font-bold uppercase tracking-wider text-white">Watch Tutorial</Text>
              </Pressable> : null}

              <Pressable onPress={() => setPreviewExercise(undefined)} className="mt-3 items-center py-3">
                <Text className="text-sm font-semibold text-muted">Close</Text>
              </Pressable>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

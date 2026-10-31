import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, Text, View } from "react-native";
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
import { getExerciseIcon } from "@/utils/exerciseIcons";

type Nav = NativeStackNavigationProp<RootStackParamList, "CustomWorkoutDetails">;
type Route = RouteProp<RootStackParamList, "CustomWorkoutDetails">;

function titleCase(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function getExerciseVideoUrl(exercise: CustomWorkoutExercise): string {
  const query = `${exercise.name} exercise tutorial`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function CustomWorkoutDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const [workout, setWorkout] = useState<CustomWorkout | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<CustomWorkoutExercise>();

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      getCustomWorkoutById(params.customWorkoutId)
        .then((data) => {
          if (!cancelled) setWorkout(data);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [params.customWorkoutId])
  );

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
      notify("Workout completed", "Your weekly progress has been updated.");
    } catch {
      notify("Unable to complete workout", "Please try again.");
    } finally {
      setIsCompleting(false);
    }
  };

  if (isLoading || !workout) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#2563EB" />
      </SafeAreaView>
    );
  }

  const heroImage = getWorkoutImage(workout.categoryKey ?? "CUSTOM") ?? getWorkoutImage("CUSTOM")!;
  const difficultyLabel = workout.difficulty ? titleCase(workout.difficulty) : undefined;
  const categoryLabel = workout.categoryKey ? workout.categoryKey.replace(/_/g, " ") : undefined;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="pb-16 pt-2">
        {/* ── HERO ──────────────────────────────────────────── */}
        <View
          className="mx-5 mb-6 h-64 items-center justify-center overflow-hidden rounded-[34px] border border-slate-100 p-6 shadow-card shadow-slate-900/10"
          style={{ backgroundColor: heroImage.lightBg }}
        >
          <Image source={heroImage.image} style={{ width: "85%", height: "85%" }} resizeMode="contain" />
          {difficultyLabel ? (
            <View className="absolute left-6 top-6 rounded-full bg-white/95 px-4 py-2 shadow-sm border border-slate-200/60">
              <Text className="text-sm font-bold uppercase tracking-[1.2px] text-primary">{difficultyLabel}</Text>
            </View>
          ) : null}
        </View>

        <View className="px-5">
          <Text className="text-3xl font-bold tracking-tight text-text">{workout.title}</Text>
          {workout.description ? <Text className="mt-3 text-sm leading-6 text-muted">{workout.description}</Text> : null}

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
                <MaterialCommunityIcons name="chevron-right" size={22} color="#CBD5E1" />
              </Pressable>
            );
          })}

          {workout.assignedBy ? (
            <View className="mt-6">
              <PrimaryButton title={workout.completedAt ? "Workout Completed" : "Mark Workout Complete"} onPress={handleComplete} loading={isCompleting} disabled={!!workout.completedAt} />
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

              {(() => {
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

              <Pressable
                onPress={() => Linking.openURL(getExerciseVideoUrl(previewExercise))}
                className="mt-2 flex-row items-center justify-center rounded-[20px] bg-red-600 px-5 py-4 active:opacity-90"
              >
                <MaterialCommunityIcons name="youtube" size={20} color="#ffffff" />
                <Text className="ml-2 text-sm font-bold uppercase tracking-wider text-white">Watch Tutorial</Text>
              </Pressable>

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

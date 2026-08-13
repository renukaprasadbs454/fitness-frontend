import { useEffect, useRef, useState } from "react";
import { RouteProp, useRoute } from "@react-navigation/native";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { RootStackParamList } from "@/types/navigation";
import { PrimaryButton } from "@/components/PrimaryButton";
import { BackButton } from "@/components/BackButton";
import { WorkoutVideoPlayer } from "@/components/WorkoutVideoPlayer";
import { SafeAreaView } from "react-native-safe-area-context";
import { completeWorkout, getWorkoutById, scheduleWorkout, type WorkoutPlan } from "@/services/workout.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { InputField } from "@/components/InputField";
import { getWorkoutImage } from "@/utils/workoutImages";

type Route = RouteProp<RootStackParamList, "WorkoutDetails">;

function formatElapsed(seconds: number) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function getWorkoutVideoUrl(workout: WorkoutPlan): string {
  if (workout.videoUrl && workout.videoUrl.trim() !== "") {
    return workout.videoUrl;
  }
  const query = (workout.title || workout.category || "workout").toLowerCase().trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function WorkoutDetailsScreen() {
  const route = useRoute<Route>();
  const [workout, setWorkout] = useState<WorkoutPlan>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [sessionActive, setSessionActive] = useState(false);
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const tomorrow = new Date(Date.now() + 86400000);
  const [scheduleDate, setScheduleDate] = useState(tomorrow.toISOString().slice(0, 10));
  const [scheduleTime, setScheduleTime] = useState("07:00");
  const [scheduleError, setScheduleError] = useState<string>();
  const [scheduleSuccess, setScheduleSuccess] = useState<string>();
  const [isScheduling, setIsScheduling] = useState(false);

  useEffect(() => {
    getWorkoutById(route.params.workoutId)
      .then(setWorkout)
      .catch((err) => setError(getAuthErrorMessage(err, "Unable to load this workout.")))
      .finally(() => setIsLoading(false));
  }, [route.params.workoutId]);

  useEffect(() => {
    if (sessionActive) {
      intervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [sessionActive]);

  const handleOpenVideo = () => {
    if (!workout) return;
    const url = getWorkoutVideoUrl(workout);
    Linking.openURL(url);
  };

  const handleStart = () => {
    setSessionActive(true);
    setCompletedExercises({});
    setElapsedSeconds(0);
    setIsDone(false);
  };

  const toggleExercise = (exerciseId: string) => {
    setCompletedExercises((current) => ({ ...current, [exerciseId]: !current[exerciseId] }));
  };

  const handleSchedule = async () => {
    if (!workout) return;

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(scheduleDate.trim());
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(scheduleTime.trim());
    if (!match || !timeMatch) {
      setScheduleError("Enter a valid date (YYYY-MM-DD) and time (HH:MM).");
      setScheduleSuccess(undefined);
      return;
    }

    const [, year, month, day] = match;
    const [, hour, minute] = timeMatch;
    const when = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));

    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) {
      setScheduleError("Pick a date and time in the future.");
      setScheduleSuccess(undefined);
      return;
    }

    setIsScheduling(true);
    setScheduleError(undefined);
    setScheduleSuccess(undefined);

    try {
      await scheduleWorkout(workout.id, when.toISOString());
      setScheduleSuccess(`Scheduled for ${when.toLocaleString()}.`);
    } catch (err) {
      setScheduleError(getAuthErrorMessage(err, "Unable to schedule this workout."));
    } finally {
      setIsScheduling(false);
    }
  };

  const handleFinish = async () => {
    if (!workout) return;

    setIsFinishing(true);
    setError(undefined);

    try {
      await completeWorkout(workout.id);
      clearInterval(intervalRef.current);
      setSessionActive(false);
      setIsDone(true);
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to mark this workout complete."));
    } finally {
      setIsFinishing(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (!workout) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
        <BackButton />
        <View className="flex-1 items-center justify-center px-5">
          <Text className="text-base text-muted">{error ?? "Workout not found."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const totalExercises = workout.exerciseDetails.length;
  const doneCount = Object.values(completedExercises).filter(Boolean).length;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="pb-10 pt-2">

        {/* ── HERO: Cover Photo, Keyword PNG, or Gradient ─────── */}
        {(() => {
          const localImageConfig = getWorkoutImage(workout.category || workout.title);

          if (workout.imageUrl && (workout.imageUrl.startsWith("http") || workout.imageUrl.startsWith("file"))) {
            return (
              <View className="mx-5 mb-6 overflow-hidden rounded-[34px] shadow-card shadow-slate-900/10 h-64">
                <Image source={{ uri: workout.imageUrl }} className="h-full w-full" resizeMode="cover" />
                <LinearGradient colors={["transparent", "rgba(0,0,0,0.55)"]} className="absolute inset-0 justify-end p-6">
                  <View className="self-start rounded-full bg-white/20 px-4 py-2 border border-white/30">
                    <Text className="text-sm font-semibold text-white">{workout.difficulty}</Text>
                  </View>
                </LinearGradient>
              </View>
            );
          }

          if (localImageConfig) {
            return (
              <View className="mx-5 mb-6 h-64 items-center justify-center p-6 overflow-hidden rounded-[34px] border border-slate-100 shadow-card shadow-slate-900/10 relative" style={{ backgroundColor: localImageConfig.lightBg }}>
                <Image source={localImageConfig.image} style={{ width: "85%", height: "85%" }} resizeMode="contain" />
                <View className="absolute left-6 top-6 rounded-full bg-white/95 px-4 py-2 shadow-sm border border-slate-200/60">
                  <Text className="text-sm font-bold uppercase tracking-[1.2px]" style={{ color: workout.accent }}>
                    {workout.difficulty}
                  </Text>
                </View>
              </View>
            );
          }

          return (
            <View className="mx-5 mb-6 overflow-hidden rounded-[34px] shadow-card shadow-slate-900/10">
              <LinearGradient colors={[`${workout.accent}25`, "#ffffff"]} className="h-64 p-6">
                <View className="mt-auto self-start rounded-full bg-white/80 px-4 py-2">
                  <Text className="text-sm font-semibold" style={{ color: workout.accent }}>{workout.difficulty}</Text>
                </View>
              </LinearGradient>
            </View>
          );
        })()}

        {/* ── TITLE + DESCRIPTION ───────────────────────────── */}
        <View className="px-5">
          <Text className="text-3xl font-bold tracking-tight text-text">{workout.title}</Text>
          <Text className="mt-3 text-sm leading-6 text-muted">{workout.description}</Text>

          {/* Duration / Difficulty chips + Video Button */}
          <View className="my-6 flex-row items-center justify-between">
            <View className="flex-row">
              <View className="mr-3 rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Duration</Text>
                <Text className="mt-1 font-semibold text-slate-900">{workout.duration}</Text>
              </View>
              <View className="rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
                <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Difficulty</Text>
                <Text className="mt-1 font-semibold text-slate-900">{workout.difficulty}</Text>
              </View>
            </View>

            {/* Quick Video Chip */}
            <Pressable
              onPress={handleOpenVideo}
              className="flex-row items-center rounded-[22px] bg-red-600 px-4 py-3.5 shadow-md shadow-red-600/30 active:opacity-90"
            >
              <MaterialCommunityIcons name="youtube" size={20} color="#ffffff" />
              <Text className="ml-2 text-xs font-bold text-white uppercase tracking-wider">Video</Text>
            </Pressable>
          </View>

          {/* ── VIDEO PLAYER / YOUTUBE CARD ────────────────── */}
          {workout.videoUrl ? (
            <WorkoutVideoPlayer videoUrl={workout.videoUrl} accent={workout.accent} />
          ) : (
            <Pressable
              onPress={handleOpenVideo}
              className="mb-6 flex-row items-center justify-between rounded-[24px] bg-red-50 border border-red-100 p-4 shadow-soft active:bg-red-100/60"
            >
              <View className="flex-row items-center">
                <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-red-600 shadow-sm">
                  <MaterialCommunityIcons name="play" size={24} color="#ffffff" />
                </View>
                <View>
                  <Text className="text-base font-bold text-slate-900">Watch Video</Text>
                  <Text className="text-xs text-slate-500">Search "{workout.title}" on YouTube</Text>
                </View>
              </View>
              <View className="rounded-full bg-red-600 px-4 py-2 shadow-sm">
                <Text className="text-xs font-bold text-white uppercase tracking-wider">Video</Text>
              </View>
            </Pressable>
          )}

          {/* ── SCHEDULE CARD (hidden during active session) ── */}
          {!sessionActive ? (
            <View className="mb-6 rounded-[24px] bg-white p-5 shadow-soft shadow-slate-900/5">
              <Text className="mb-3 text-base font-semibold text-slate-900">Schedule This Workout</Text>
              <View className="flex-row">
                <View className="mr-3 flex-1">
                  <InputField
                    label="Date"
                    placeholder="YYYY-MM-DD"
                    value={scheduleDate}
                    onChangeText={setScheduleDate}
                  />
                </View>
                <View className="flex-1">
                  <InputField
                    label="Time"
                    placeholder="HH:MM"
                    value={scheduleTime}
                    onChangeText={setScheduleTime}
                  />
                </View>
              </View>
              {scheduleError ? <Text className="mb-3 px-2 text-sm text-orange-500">{scheduleError}</Text> : null}
              {scheduleSuccess ? <Text className="mb-3 px-2 text-sm text-emerald-600">{scheduleSuccess}</Text> : null}
              <PrimaryButton title="Schedule Workout" onPress={handleSchedule} loading={isScheduling} />
            </View>
          ) : null}

          {/* ── LIVE SESSION TIMER ───────────────────────────── */}
          {sessionActive ? (
            <View className="mb-6 items-center rounded-[24px] bg-white p-5 shadow-soft shadow-slate-900/5">
              <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted">Elapsed Time</Text>
              <Text className="mt-1 text-4xl font-bold tracking-tight text-text">{formatElapsed(elapsedSeconds)}</Text>
              <Text className="mt-2 text-sm text-muted">{doneCount} of {totalExercises} exercises done</Text>
            </View>
          ) : null}

          {/* ── EXERCISES LIST ───────────────────────────────── */}
          <Text className="mb-4 text-xl font-semibold text-slate-900">Exercises List</Text>
          {workout.exerciseDetails.map((exercise) => (
            <Pressable
              key={exercise.id}
              onPress={() => sessionActive && toggleExercise(exercise.id)}
              className="mb-3 flex-row items-center justify-between rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5"
            >
              <View className="flex-1 pr-3">
                <Text className="text-sm font-semibold text-slate-800">{exercise.name}</Text>
                {exercise.sets || exercise.reps ? (
                  <Text className="mt-1 text-xs text-muted">{exercise.sets ?? "-"} sets × {exercise.reps ?? "-"} reps</Text>
                ) : null}
              </View>
              {sessionActive ? (
                <MaterialCommunityIcons
                  name={completedExercises[exercise.id] ? "check-circle" : "checkbox-blank-circle-outline"}
                  size={26}
                  color={completedExercises[exercise.id] ? "#22C55E" : "#94A3B8"}
                />
              ) : null}
            </Pressable>
          ))}

          {error ? <Text className="mb-4 mt-2 px-2 text-sm text-orange-500">{error}</Text> : null}

          {/* ── CTA ─────────────────────────────────────────── */}
          {isDone ? (
            <View className="mt-2 items-center rounded-[24px] bg-emerald-50 p-5">
              <MaterialCommunityIcons name="check-decagram" size={32} color="#22C55E" />
              <Text className="mt-2 text-base font-semibold text-emerald-700">Workout completed!</Text>
            </View>
          ) : sessionActive ? (
            <PrimaryButton title="Finish Workout" onPress={handleFinish} loading={isFinishing} />
          ) : (
            <PrimaryButton title="Start Workout" onPress={handleStart} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, Text, TextInput, View } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp } from "@react-navigation/native";
import MaterialCommunityIcons from "@/components/Icon";
import { WorkoutCard } from "@/components/WorkoutCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import {
  deleteAssignedWorkout,
  getAssignedWorkouts,
  getCustomWorkouts,
  getWorkouts,
  updateAssignedWorkout,
  type AssignedWorkoutPlan,
  type CustomWorkout,
  type WorkoutPlan
} from "@/services/workout.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Workouts">,
  NativeStackNavigationProp<RootStackParamList>
>;

const ASSIGNED_PREVIEW = 3;

function startOfToday() {
  return new Date().setHours(0, 0, 0, 0);
}

function dayLabel(iso: string) {
  const date = new Date(iso);
  return new Date(date).setHours(0, 0, 0, 0) === startOfToday() ? "Today"
    : date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

/** Today's and coming workouts first, soonest on top, then undated ones, then past days. */
function byScheduledDay(a: AssignedWorkoutPlan, b: AssignedWorkoutPlan) {
  const group = ({ scheduledAt }: AssignedWorkoutPlan) => !scheduledAt ? 1 : new Date(scheduledAt).getTime() >= startOfToday() ? 0 : 2;
  const time = ({ scheduledAt }: AssignedWorkoutPlan) => scheduledAt ? new Date(scheduledAt).getTime() : 0;
  return group(a) - group(b) || (group(a) === 2 ? time(b) - time(a) : time(a) - time(b));
}

export function WorkoutsScreen() {
  const navigation = useNavigation<Nav>();
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  const [customWorkouts, setCustomWorkouts] = useState<CustomWorkout[]>([]);
  const [assignedWorkouts, setAssignedWorkouts] = useState<AssignedWorkoutPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAllAssigned, setShowAllAssigned] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<AssignedWorkoutPlan | null>(null);
  const [editNote, setEditNote] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const loadWorkouts = useCallback(async () => {
      const [{ items }, custom, assigned] = await Promise.all([
        getWorkouts().catch(() => ({ items: [] as WorkoutPlan[] })),
        getCustomWorkouts().catch(() => [] as CustomWorkout[]),
        getAssignedWorkouts().catch(() => [] as AssignedWorkoutPlan[])
      ]);
      setWorkouts(items);
      setCustomWorkouts(custom);
      setAssignedWorkouts(assigned);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void loadWorkouts().catch(() => undefined).finally(() => { if (!cancelled) setIsLoading(false); });
      return () => { cancelled = true; };
    }, [loadWorkouts])
  );

  const refreshWorkouts = useCallback(async () => {
    setIsRefreshing(true);
    try { await loadWorkouts(); } finally { setIsRefreshing(false); }
  }, [loadWorkouts]);

  const handleDeleteAssigned = (item: AssignedWorkoutPlan) => {
    confirmAction(
      "Remove this workout?",
      `This removes "${item.plan.title}" from your assigned workouts.`,
      async () => {
        try {
          await deleteAssignedWorkout(item.id);
          setAssignedWorkouts((current) => current.filter((entry) => entry.id !== item.id));
        } catch {
          notify("Unable to remove workout", "Please try again.");
        }
      },
      "Remove"
    );
  };

  const orderedAssigned = [...assignedWorkouts].sort(byScheduledDay);
  const visibleAssigned = showAllAssigned ? orderedAssigned : orderedAssigned.slice(0, ASSIGNED_PREVIEW);

  const openEditAssigned = (item: AssignedWorkoutPlan) => {
    setEditingAssignment(item);
    setEditNote(item.note ?? "");
  };

  const handleSaveNote = async () => {
    if (!editingAssignment) return;

    setIsSavingNote(true);
    try {
      await updateAssignedWorkout(editingAssignment.id, { note: editNote.trim() || null });
      setAssignedWorkouts((current) =>
        current.map((entry) => (entry.id === editingAssignment.id ? { ...entry, note: editNote.trim() || null } : entry))
      );
      setEditingAssignment(null);
    } catch {
      notify("Unable to save note", "Please try again.");
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <>
      <FlatList
      className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
      contentContainerClassName="px-5 pb-32 pt-5"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshWorkouts} />}
      data={workouts}
      keyExtractor={(item) => item.id}
      windowSize={7}
      maxToRenderPerBatch={6}
      initialNumToRender={6}
      removeClippedSubviews
      ListHeaderComponent={
        <>
          <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Workouts</Text>
          <Text className="mb-4 text-sm leading-6 text-muted">Training plans tailored to your goals, with clear intensity and duration cues.</Text>
          <View className="mb-6 flex-row flex-wrap gap-3">
            <Pressable
              onPress={() => navigation.navigate("CreateCustomWorkout")}
              className="flex-row items-center rounded-full bg-primary px-4 py-2.5"
            >
              <MaterialCommunityIcons name="plus" size={18} color="#FFFFFF" />
              <Text className="ml-1 text-sm font-semibold text-white">Custom Workout</Text>
            </Pressable>
          </View>
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

          {assignedWorkouts.length > 0 ? (
            <>
              <Text className="mb-4 text-xl font-bold tracking-tight text-text">Assigned to You</Text>
              {visibleAssigned.map((item) => (
                <View key={item.id} className="relative">
                  <WorkoutCard
                    title={item.plan.title}
                    description={item.plan.description ?? ""}
                    duration={item.plan.duration}
                    difficulty={item.plan.difficulty}
                    accent={item.plan.accent}
                    category={item.plan.category}
                    imageUrl={item.plan.imageUrl}
                    tag={item.scheduledAt
                      ? `${dayLabel(item.scheduledAt)} · From ${item.assignedByName}`
                      : `Personalised workout from ${item.assignedByName}`}
                    note={item.note}
                    onPress={() => navigation.navigate("WorkoutDetails", { workoutId: item.plan.id })}
                  />
                  <View className="absolute right-4 top-4 flex-row gap-2">
                    <Pressable
                      onPress={() => openEditAssigned(item)}
                      hitSlop={8}
                      className="h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm border border-slate-200/60"
                    >
                      <MaterialCommunityIcons name="pencil-outline" size={16} color="#2563EB" />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteAssigned(item)}
                      hitSlop={8}
                      className="h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm border border-slate-200/60"
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={16} color="#F97316" />
                    </Pressable>
                  </View>
                </View>
              ))}
              {assignedWorkouts.length > ASSIGNED_PREVIEW ? (
                <Pressable accessibilityRole="button" onPress={() => setShowAllAssigned(!showAllAssigned)} className="mb-6 items-center rounded-2xl bg-primary/10 p-3">
                  <Text className="font-semibold text-primary">{showAllAssigned ? "Show fewer" : `Show all ${assignedWorkouts.length} assigned workouts`}</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}

          {customWorkouts.length > 0 ? (
            <>
              <Text className="mb-4 text-xl font-bold tracking-tight text-text">My Custom Workouts</Text>
              {customWorkouts.map((item) => (
                <WorkoutCard
                  key={item.id}
                  title={item.title}
                  description={item.description ?? ""}
                  duration={item.durationMinutes ? `${item.durationMinutes} min` : "Custom"}
                  difficulty={item.difficulty ?? "CUSTOM"}
                  accent="#2563EB"
                  category="CUSTOM"
                  imageUrl={item.imageUrl}
                  tag={[
                    item.assignedBy ? `From ${item.assignedBy.fullName}` : undefined,
                    item.scheduleType === "DAILY" ? "Every day" : item.scheduleType === "WEEKLY" ? `Weekly · ${(item.scheduleDays ?? []).map((day) => day.slice(0, 3)).join(", ")}` : item.scheduledAt ? `Scheduled · ${new Date(item.scheduledAt).toLocaleDateString()}` : undefined
                  ].filter(Boolean).join(" · ") || undefined}
                  onPress={() => navigation.navigate("CustomWorkoutDetails", { customWorkoutId: item.id })}
                />
              ))}
              <Text className="mb-4 mt-2 text-xl font-bold tracking-tight text-text">Workout Library</Text>
            </>
          ) : null}
        </>
      }
      renderItem={({ item }) => (
        <WorkoutCard
          title={item.title}
          description={item.description ?? ""}
          duration={item.duration}
          difficulty={item.difficulty}
          accent={item.accent}
          category={item.category}
          imageUrl={item.imageUrl}
          onPress={() => navigation.navigate("WorkoutDetails", { workoutId: item.id })}
        />
      )}
      />

      <Modal visible={!!editingAssignment} transparent animationType="slide" onRequestClose={() => setEditingAssignment(null)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setEditingAssignment(null)}>
          {editingAssignment ? (
            <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
              <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />
              <Text className="text-xl font-bold tracking-tight text-text">{editingAssignment.plan.title}</Text>
              <Text className="mb-4 mt-1 text-sm text-muted">Edit your note for this assigned workout.</Text>
              <TextInput
                value={editNote}
                onChangeText={setEditNote}
                placeholder="Add a note"
                placeholderTextColor="#94A3B8"
                multiline
                className="mb-4 min-h-[96px] rounded-[24px] border border-border bg-white px-5 py-4 text-base text-slate-900"
              />
              <PrimaryButton title="Save Note" onPress={handleSaveNote} loading={isSavingNote} />
              <Pressable onPress={() => setEditingAssignment(null)} className="mt-3 items-center py-3">
                <Text className="text-sm font-semibold text-muted">Cancel</Text>
              </Pressable>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </>
  );
}

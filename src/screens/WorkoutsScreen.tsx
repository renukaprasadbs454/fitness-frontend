import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp } from "@react-navigation/native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { WorkoutCard } from "@/components/WorkoutCard";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import { getCustomWorkouts, getWorkouts, type CustomWorkout, type WorkoutPlan } from "@/services/workout.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Workouts">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function WorkoutsScreen() {
  const navigation = useNavigation<Nav>();
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  const [customWorkouts, setCustomWorkouts] = useState<CustomWorkout[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      Promise.all([getWorkouts(), getCustomWorkouts()])
        .then(([{ items }, custom]) => {
          if (!cancelled) {
            setWorkouts(items);
            setCustomWorkouts(custom);
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  return (
    <FlatList
      className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
      contentContainerClassName="px-5 pb-32 pt-5"
      data={workouts}
      keyExtractor={(item) => item.id}
      windowSize={7}
      maxToRenderPerBatch={6}
      initialNumToRender={6}
      removeClippedSubviews
      ListHeaderComponent={
        <>
          <View className="mb-1 flex-row items-center justify-between">
            <Text className="text-3xl font-bold tracking-tight text-text">Workouts</Text>
            <Pressable
              onPress={() => navigation.navigate("CreateCustomWorkout")}
              className="flex-row items-center rounded-full bg-primary px-4 py-2.5"
            >
              <MaterialCommunityIcons name="plus" size={18} color="#FFFFFF" />
              <Text className="ml-1 text-sm font-semibold text-white">Custom Workout</Text>
            </Pressable>
          </View>
          <Text className="mb-6 text-sm leading-6 text-muted">Training plans tailored to your goals, with clear intensity and duration cues.</Text>
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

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
  );
}

import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Text } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp } from "@react-navigation/native";
import { WorkoutCard } from "@/components/WorkoutCard";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import { getWorkouts, type WorkoutPlan } from "@/services/workout.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Workouts">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function WorkoutsScreen() {
  const navigation = useNavigation<Nav>();
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      getWorkouts()
        .then(({ items }) => {
          if (!cancelled) setWorkouts(items);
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
          <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Workouts</Text>
          <Text className="mb-6 text-sm leading-6 text-muted">Training plans tailored to your goals, with clear intensity and duration cues.</Text>
          {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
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


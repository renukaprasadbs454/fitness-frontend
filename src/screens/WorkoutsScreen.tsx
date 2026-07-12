import { ScrollView, Text } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp } from "@react-navigation/native";
import workouts from "@/mocks/workouts.json";
import { WorkoutCard } from "@/components/WorkoutCard";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Workouts">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function WorkoutsScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Workouts</Text>
      <Text className="mb-6 text-sm leading-6 text-muted">Large, premium training cards designed for a coaching product demo with clear intensity and duration cues.</Text>
      {workouts.map((workout) => (
        <WorkoutCard
          key={workout.id}
          title={workout.title}
          description={workout.description}
          duration={workout.duration}
          difficulty={workout.difficulty}
          accent={workout.accent}
          onPress={() => navigation.navigate("WorkoutDetails", { workoutId: workout.id })}
        />
      ))}
    </ScrollView>
  );
}

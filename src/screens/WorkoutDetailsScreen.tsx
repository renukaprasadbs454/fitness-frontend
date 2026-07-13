import { RouteProp, useRoute } from "@react-navigation/native";
import { ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import workouts from "@/mocks/workouts.json";
import { RootStackParamList } from "@/types/navigation";
import { PrimaryButton } from "@/components/PrimaryButton";
import { BackButton } from "@/components/BackButton";
import { SafeAreaView } from "react-native-safe-area-context";

type Route = RouteProp<RootStackParamList, "WorkoutDetails">;

export function WorkoutDetailsScreen() {
  const route = useRoute<Route>();
  const workout = workouts.find((item) => item.id === route.params.workoutId) ?? workouts[0];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-2">
        <LinearGradient colors={[`${workout.accent}25`, "#ffffff"]} className="mb-6 h-64 rounded-[34px] p-6 shadow-card shadow-slate-900/10">
          <View className="mt-auto self-start rounded-full bg-white/80 px-4 py-2">
            <Text className="text-sm font-semibold" style={{ color: workout.accent }}>{workout.difficulty}</Text>
          </View>
        </LinearGradient>
        <Text className="text-3xl font-bold tracking-tight text-text">{workout.title}</Text>
        <Text className="mt-3 text-sm leading-6 text-muted">{workout.description}</Text>
        <View className="my-6 flex-row">
          <View className="mr-3 rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
            <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Duration</Text>
            <Text className="mt-1 font-semibold text-slate-900">{workout.duration}</Text>
          </View>
          <View className="rounded-[22px] bg-white px-4 py-3 shadow-soft shadow-slate-900/5">
            <Text className="text-xs uppercase tracking-[1.1px] text-slate-400">Difficulty</Text>
            <Text className="mt-1 font-semibold text-slate-900">{workout.difficulty}</Text>
          </View>
        </View>
        <Text className="mb-4 text-xl font-semibold text-slate-900">Exercises List</Text>
        {workout.exercises.map((exercise) => (
          <View key={exercise} className="mb-3 rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-700">{exercise}</Text>
          </View>
        ))}
        <PrimaryButton title="Start Workout" />
      </ScrollView>
    </SafeAreaView>
  );
}

import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { MetricCard } from "@/components/MetricCard";
import { GoalChip } from "@/components/GoalChip";
import { SectionHeader } from "@/components/SectionHeader";
import { colors } from "@/theme/colors";
import { BackButton } from "@/components/BackButton";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import {
  calculateCalories,
  GENDER_VALUES,
  ACTIVITY_LEVEL_VALUES,
  GOAL_VALUES,
  type Gender,
  type ActivityLevel,
  type Goal,
  type CalorieLog
} from "@/services/calorie.service";
import { getAuthErrorMessage } from "@/services/auth.service";

const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Male",
  FEMALE: "Female",
  OTHER: "Other",
  PREFER_NOT_TO_SAY: "Prefer not to say"
};

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  SEDENTARY: "Sedentary",
  LIGHT: "Light",
  MODERATE: "Moderate",
  ACTIVE: "Active",
  VERY_ACTIVE: "Very Active"
};

const GOAL_LABELS: Record<Goal, string> = {
  WEIGHT_LOSS: "Weight Loss",
  MUSCLE_GAIN: "Muscle Gain",
  STRENGTH: "Strength",
  ENDURANCE: "Endurance",
  GENERAL_FITNESS: "General Fitness",
  REHAB: "Rehab"
};

export function CalorieCalculatorScreen() {
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [gender, setGender] = useState<Gender>("MALE");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("MODERATE");
  const [goal, setGoal] = useState<Goal>("GENERAL_FITNESS");
  const [result, setResult] = useState<CalorieLog>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [genderExpanded, setGenderExpanded] = useState(false);
  const [activityExpanded, setActivityExpanded] = useState(false);
  const [goalExpanded, setGoalExpanded] = useState(false);

  const handleCalculate = async () => {
    const ageNum = Number(age);
    const weightKg = Number(weight);
    const heightCm = Number(height);

    if (!ageNum || !weightKg || !heightCm) {
      setError("Enter your age, weight, and height.");
      return;
    }

    setError(undefined);
    setIsSubmitting(true);

    try {
      const log = await calculateCalories({ age: ageNum, gender, heightCm, weightKg, activityLevel, goal });
      setResult(log);
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to calculate calories."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Calorie Calculator</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">BMR and activity-based calorie targets for maintenance and your goal.</Text>
        <InputField label="Age" placeholder="29" value={age} onChangeText={setAge} keyboardType="numeric" />
        <InputField label="Weight (kg)" placeholder="88" value={weight} onChangeText={setWeight} keyboardType="numeric" />
        <InputField label="Height (cm)" placeholder="173" value={height} onChangeText={setHeight} keyboardType="numeric" />

        <SectionHeader
          title="Gender"
          actionLabel={genderExpanded ? "Show less" : "View all"}
          onPressAction={() => setGenderExpanded((current) => !current)}
        />
        {genderExpanded ? (
          <View className="mb-2 flex-row flex-wrap">
            {GENDER_VALUES.map((value) => (
              <GoalChip key={value} label={GENDER_LABELS[value]} selected={gender === value} onPress={() => setGender(value)} />
            ))}
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2" contentContainerClassName="flex-row">
            {GENDER_VALUES.map((value) => (
              <GoalChip key={value} label={GENDER_LABELS[value]} selected={gender === value} onPress={() => setGender(value)} />
            ))}
          </ScrollView>
        )}

        <SectionHeader
          title="Activity Level"
          actionLabel={activityExpanded ? "Show less" : "View all"}
          onPressAction={() => setActivityExpanded((current) => !current)}
        />
        {activityExpanded ? (
          <View className="mb-2 flex-row flex-wrap">
            {ACTIVITY_LEVEL_VALUES.map((value) => (
              <GoalChip key={value} label={ACTIVITY_LABELS[value]} selected={activityLevel === value} onPress={() => setActivityLevel(value)} />
            ))}
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2" contentContainerClassName="flex-row">
            {ACTIVITY_LEVEL_VALUES.map((value) => (
              <GoalChip key={value} label={ACTIVITY_LABELS[value]} selected={activityLevel === value} onPress={() => setActivityLevel(value)} />
            ))}
          </ScrollView>
        )}

        <SectionHeader
          title="Goal"
          actionLabel={goalExpanded ? "Show less" : "View all"}
          onPressAction={() => setGoalExpanded((current) => !current)}
        />
        {goalExpanded ? (
          <View className="mb-2 flex-row flex-wrap">
            {GOAL_VALUES.map((value) => (
              <GoalChip key={value} label={GOAL_LABELS[value]} selected={goal === value} onPress={() => setGoal(value)} />
            ))}
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2" contentContainerClassName="flex-row">
            {GOAL_VALUES.map((value) => (
              <GoalChip key={value} label={GOAL_LABELS[value]} selected={goal === value} onPress={() => setGoal(value)} />
            ))}
          </ScrollView>
        )}

        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}
        <PrimaryButton title="Calculate" onPress={handleCalculate} loading={isSubmitting} />
        {result ? (
          <View className="mt-6">
            <MetricCard title="BMR" value={`${Math.round(Number(result.bmr))} kcal/day`} icon="fire-circle" accent={colors.primary} />
            <MetricCard title="Maintenance (TDEE)" value={`${Math.round(Number(result.tdee))} kcal/day`} icon="scale-balance" accent={colors.secondary} />
            <MetricCard title="Target Calories" value={`${Math.round(Number(result.targetCalories))} kcal/day`} icon="trending-up" accent={colors.success} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

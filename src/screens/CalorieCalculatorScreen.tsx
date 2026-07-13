import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { MetricCard } from "@/components/MetricCard";
import { colors } from "@/theme/colors";
import { BackButton } from "@/components/BackButton";

export function CalorieCalculatorScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Calorie Calculator</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Mock BMR and activity-based calorie targets for maintenance and goal planning.</Text>
        <InputField label="Age" placeholder="28" value="29" />
        <InputField label="Gender" placeholder="Male / Female" value="Male" />
        <InputField label="Weight" placeholder="88 kg" value="88" />
        <InputField label="Height" placeholder="173 cm" value="173" />
        <InputField label="Activity Level" placeholder="Moderately active" value="Moderately active" />
        <PrimaryButton title="Calculate" />
        <View className="mt-6">
          <MetricCard title="Maintenance Calories" value="2,380 kcal/day" icon="fire-circle" accent={colors.primary} />
          <MetricCard title="Weight Loss Calories" value="1,950 kcal/day" icon="trending-down" accent={colors.success} />
          <MetricCard title="Weight Gain Calories" value="2,780 kcal/day" icon="trending-up" accent={colors.danger} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

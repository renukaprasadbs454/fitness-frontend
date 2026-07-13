import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { Gauge } from "@/components/Gauge";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";

export function BMICalculatorScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">BMI Calculator</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Calculate your body mass index with a clean, clinical-style preview.</Text>
        <InputField label="Height" placeholder="Enter height in cm" value="173" />
        <InputField label="Weight" placeholder="Enter weight in kg" value="88" />
        <PrimaryButton title="Calculate BMI" />
        <View className="mt-6">
          <Gauge value="29.4" category="Overweight" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

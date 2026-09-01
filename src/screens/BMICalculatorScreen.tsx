import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { BmiTrendChart } from "@/components/BmiTrendChart";
import { Gauge } from "@/components/Gauge";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { StatCard } from "@/components/StatCard";
import { SectionHeader } from "@/components/SectionHeader";
import { calculateBmi, getBmiHistory, type BmiLog } from "@/services/bmi.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

export function BMICalculatorScreen() {
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [result, setResult] = useState<BmiLog>();
  const [history, setHistory] = useState<BmiLog[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [historyExpanded, setHistoryExpanded] = useState(false);

  useEffect(() => {
    getBmiHistory({ limit: 30 })
      .then(({ items }) => {
        setHistory(items);
        if (items[0]) setResult(items[0]);
      })
      .catch(() => undefined);
  }, []);

  const handleCalculate = async () => {
    const heightCm = Number(height);
    const weightKg = Number(weight);

    if (!heightCm || !weightKg) {
      setError("Enter both height and weight.");
      return;
    }

    setError(undefined);
    setIsSubmitting(true);

    try {
      const log = await calculateBmi({ heightCm, weightKg });
      setResult(log);
      setHistory((current) => [log, ...current].slice(0, 30));
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to calculate BMI."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">BMI Calculator</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Calculate your body mass index and track it over time.</Text>
        <InputField
          label="Height (cm)"
          placeholder="Enter height in cm"
          value={height}
          onChangeText={setHeight}
          keyboardType="numeric"
        />
        <InputField
          label="Weight (kg)"
          placeholder="Enter weight in kg"
          value={weight}
          onChangeText={setWeight}
          keyboardType="numeric"
        />
        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}
        <PrimaryButton title="Calculate BMI" onPress={handleCalculate} loading={isSubmitting} />
        {result ? (
          <View className="mt-6">
            <Gauge value={Number(result.bmi).toFixed(1)} category={result.category} />
          </View>
        ) : null}
        {history.length > 0 ? (
          <View className="mt-6">
            <BmiTrendChart history={history} />
          </View>
        ) : null}
        {history.length > 0 ? (
          <View className="mt-6">
            <SectionHeader
              title="Recent History"
              actionLabel={historyExpanded ? "Show less" : "View all"}
              onPressAction={history.length > 5 ? () => setHistoryExpanded((current) => !current) : undefined}
            />
            {(historyExpanded ? history : history.slice(0, 5)).map((log) => (
              <StatCard
                key={log.id}
                label={new Date(log.createdAt).toLocaleDateString()}
                value={`${Number(log.bmi).toFixed(1)} · ${log.category}`}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

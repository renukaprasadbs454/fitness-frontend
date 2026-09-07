import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { ChartCard } from "@/components/ChartCard";
import { SectionHeader } from "@/components/SectionHeader";
import { TransformationPhotoCard } from "@/components/TransformationPhotoCard";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors } from "@/theme/colors";
import { BackButton } from "@/components/BackButton";
import { useAppStore } from "@/store/appStore";
import { pickImageFromLibrary } from "@/utils/imagePicker";
import { getProgressReport, logWeight, uploadProgressPhoto, type ProgressReport } from "@/services/progress.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

export function ProgressTrackerScreen() {
  const transformationPhotos = useAppStore((state) => state.transformationPhotos);
  const updateTransformationPhoto = useAppStore((state) => state.updateTransformationPhoto);

  const [report, setReport] = useState<ProgressReport>();
  const [isLoading, setIsLoading] = useState(true);
  const [weightInput, setWeightInput] = useState("");
  const [isLoggingWeight, setIsLoggingWeight] = useState(false);
  const [error, setError] = useState<string>();

  const loadReport = useCallback(async () => {
    try {
      const data = await getProgressReport({ range: "weekly" });
      setReport(data);
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to load progress data."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [loadReport])
  );

  const handlePickPhoto = async (angle: "front" | "back" | "left" | "right") => {
    const uri = await pickImageFromLibrary();

    if (!uri) {
      return;
    }

    updateTransformationPhoto(angle, uri);

    try {
      await uploadProgressPhoto(uri);
      loadReport();
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to upload the photo."));
    }
  };

  const handleLogWeight = async () => {
    const weightKg = Number(weightInput);

    if (!weightKg) {
      setError("Enter a valid weight.");
      return;
    }

    setIsLoggingWeight(true);
    setError(undefined);

    try {
      await logWeight({ weightKg });
      setWeightInput("");
      loadReport();
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to log your weight."));
    } finally {
      setIsLoggingWeight(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Progress Tracker</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Track your weight, BMI, and transformation over time.</Text>

        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

        <SectionHeader title="Log Weight" />
        <View className="mb-6 flex-row items-end">
          <View className="mr-3 flex-1">
            <InputField label="Weight (kg)" placeholder="88" value={weightInput} onChangeText={setWeightInput} keyboardType="numeric" />
          </View>
          <View className="mb-4">
            <PrimaryButton title="Log" onPress={handleLogWeight} loading={isLoggingWeight} />
          </View>
        </View>
        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}

        {report ? (
          <>
            <ChartCard title="Weight Trend Chart" points={report.weightTrend.length > 1 ? report.weightTrend : [0, 0]} color={colors.primary} />
            <ChartCard title="BMI Trend Chart" points={report.bmiTrend.length > 1 ? report.bmiTrend : [0, 0]} color={colors.success} />

            <SectionHeader title="Progress Timeline" subtitle="Visible momentum over time" />
            {report.timeline.length > 0 ? (
              report.timeline.map((item, index) => (
                <View key={`${item}-${index}`} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
                  <Text className="text-sm text-slate-700">{item}</Text>
                </View>
              ))
            ) : (
              <Text className="mb-3 text-sm text-muted">No activity logged this week yet.</Text>
            )}
          </>
        ) : null}

        <SectionHeader title="Transformation Photos" subtitle="Consistent progress capture from every angle" />
        <View className="mb-6 flex-row flex-wrap justify-between">
          <TransformationPhotoCard title="Front" angle="front" imageUri={transformationPhotos.front} onPress={() => handlePickPhoto("front")} />
          <TransformationPhotoCard title="Left Side" angle="left" imageUri={transformationPhotos.left} onPress={() => handlePickPhoto("left")} />
          <TransformationPhotoCard title="Right Side" angle="right" imageUri={transformationPhotos.right} onPress={() => handlePickPhoto("right")} />
          <TransformationPhotoCard title="Back" angle="back" imageUri={transformationPhotos.back} onPress={() => handlePickPhoto("back")} />
        </View>

        {report ? (
          <>
            <SectionHeader title="Weekly Analytics" />
            {report.stats.map((item) => (
              <View key={item.label} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
                <Text className="text-sm text-slate-500">{item.label}</Text>
                <Text className="mt-1 text-xl font-semibold text-slate-900">{item.value}</Text>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}


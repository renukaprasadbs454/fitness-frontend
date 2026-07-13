import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import progress from "@/mocks/progress.json";
import { ChartCard } from "@/components/ChartCard";
import { SectionHeader } from "@/components/SectionHeader";
import { colors } from "@/theme/colors";
import { BackButton } from "@/components/BackButton";

export function ProgressTrackerScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Progress Tracker</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">A premium mock analytics surface for client demos and investor walkthroughs.</Text>
        <ChartCard title="Weight Trend Chart" points={progress.weightTrend} color={colors.primary} />
        <ChartCard title="BMI Trend Chart" points={progress.bmiTrend} color={colors.success} />

        <SectionHeader title="Progress Timeline" subtitle="Visible momentum over time" />
        {progress.timeline.map((item) => (
          <View key={item} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-700">{item}</Text>
          </View>
        ))}

        <SectionHeader title="Transformation Photos" subtitle="Mock comparison gallery" />
        <View className="mb-6 flex-row justify-between">
          <View className="h-40 w-[48%] rounded-[28px] bg-slate-200 shadow-soft shadow-slate-900/5" />
          <View className="h-40 w-[48%] rounded-[28px] bg-sky-100 shadow-soft shadow-slate-900/5" />
        </View>

        <SectionHeader title="Weekly Analytics" />
        {progress.weekly.map((item) => (
          <View key={item.label} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-500">{item.label}</Text>
            <Text className="mt-1 text-xl font-semibold text-slate-900">{item.value}</Text>
          </View>
        ))}

        <SectionHeader title="Monthly Analytics" />
        {progress.monthly.map((item) => (
          <View key={item.label} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-500">{item.label}</Text>
            <Text className="mt-1 text-xl font-semibold text-slate-900">{item.value}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

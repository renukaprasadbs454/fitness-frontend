import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { BackButton } from "@/components/BackButton";
import { ChartCard } from "@/components/ChartCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { colors } from "@/theme/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { getActivityReport, type ActivityReport } from "@/services/activity.service";
import {
  StepSummary,
  openHealthProviderSetup,
  syncStepSummary
} from "@/services/health.service";
import {
  getHealthConnectDailyMetrics,
  type HealthConnectDailyMetrics
} from "@/services/healthConnect.service";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Range = "weekly" | "monthly";

export function ActivityScreen() {
  const [range, setRange] = useState<Range>("weekly");
  const [report, setReport] = useState<ActivityReport>();
  const [stepSummary, setStepSummary] = useState<StepSummary>();
  const [metrics, setMetrics] = useState<HealthConnectDailyMetrics>();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const todaySteps = useAppStore((state) => state.todaySteps);
  const setTodaySteps = useAppStore((state) => state.setTodaySteps);

  const loadActivityData = useCallback(
    async (requestPermission: boolean) => {
      setIsLoading(true);

      try {
        const [activityReport, stepResult] = await Promise.all([
          getActivityReport({ range }),
          syncStepSummary({ range, requestPermission })
        ]);

        setReport(activityReport);

        if (stepResult.ok) {
          setStepSummary(stepResult.summary);
          setTodaySteps(stepResult.summary.todaySteps);
          setError(undefined);
          // Calories and BMI are optional extras; never let them fail the screen.
          setMetrics(await getHealthConnectDailyMetrics().catch(() => undefined));
        } else {
          setError(stepResult.message);
          setMetrics(undefined);
        }
      } catch {
        setError("Unable to load activity data.");
        setMetrics(undefined);
      } finally {
        setIsLoading(false);
      }
    },
    [range, setTodaySteps]
  );

  useFocusEffect(
    useCallback(() => {
      void loadActivityData(true);
    }, [loadActivityData])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void loadActivityData(false);
      }
    });

    return () => subscription.remove();
  }, [loadActivityData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);

    try {
      await loadActivityData(true);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Activity</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Log your daily steps and track your activity trends.</Text>

        <SectionHeader title="Log Today's Steps" />
        <View className="mb-6 flex-row items-end">
          <View className="mr-3 flex-1">
            <View className="mb-4">
              <Text className="mb-2 text-sm font-semibold uppercase tracking-[1.2px] text-slate-500">Steps</Text>
              <View className="rounded-[24px] border border-border bg-white px-5 py-4 shadow-soft shadow-slate-900/5">
                <Text className="text-base text-slate-500">Today's steps</Text>
                <Text className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{todaySteps.toLocaleString()}</Text>
              </View>
            </View>
          </View>
          <View className="mb-4">
            <PrimaryButton
              title={error === "Health Connect is not installed." ? "Install" : "Sync"}
              onPress={error === "Health Connect is not installed." ? openHealthProviderSetup : handleRefresh}
              loading={isRefreshing}
            />
          </View>
        </View>
        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}

        <View className="mb-4 flex-row rounded-full bg-slate-100 p-1">
          {(["weekly", "monthly"] as Range[]).map((r) => (
            <Pressable
              key={r}
              onPress={() => setRange(r)}
              className={`flex-1 items-center rounded-full py-2 ${range === r ? "bg-primary" : ""}`}
            >
              <Text className={`text-sm font-semibold capitalize ${range === r ? "text-white" : "text-slate-600"}`}>{r}</Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

        {report ? (
          <>
            <View className="mb-3 flex-row">
              <StatCard label="Total Steps" value={stepSummary ? stepSummary.totalSteps.toLocaleString() : "—"} />
              <StatCard label="Calories" value={metrics ? Math.round(metrics.caloriesBurned).toLocaleString() : "—"} />
            </View>
            <View className="mb-3 flex-row">
              <StatCard label="Active Minutes" value={String(report.totals.activeMinutes)} />
              <StatCard label="Avg Steps/Day" value={stepSummary ? String(stepSummary.averageStepsPerDay) : "—"} />
            </View>
            <View className="mb-6 flex-row">
              <StatCard label="BMI" value={metrics?.bmi != null ? metrics.bmi.toFixed(1) : "—"} />
            </View>
            <ChartCard
              title="Steps Trend"
              points={stepSummary && stepSummary.dailyBreakdown.length > 1 ? stepSummary.dailyBreakdown.map((d) => d.steps) : [0, 0]}
              color={colors.primary}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}


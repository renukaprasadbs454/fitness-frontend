import { useCallback, useEffect, useState } from "react";
import { AppState, Image, Pressable, ScrollView, Text, View } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";

import { RootStackParamList, MainTabParamList } from "@/types/navigation";
import { ProgressRing } from "@/components/ProgressRing";
import { StatCard } from "@/components/StatCard";
import { SectionHeader } from "@/components/SectionHeader";
import { gradients } from "@/theme/gradients";
import { useAppStore } from "@/store/appStore";
import {
  getActivityReport,
  type ActivityReport,
} from "@/services/activity.service";
import { getBmiHistory, type BmiLog } from "@/services/bmi.service";
import {
  getUpcoming,
  type UpcomingCalendarItem,
} from "@/services/calendar.service";
import {
  getRecommendedWorkouts,
  type WorkoutPlan,
} from "@/services/workout.service";
import { syncStepSummary } from "@/services/health.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();

  const profileName = useAppStore((state) => state.profile.name);
  const progressPercentage = useAppStore(
    (state) => state.progressPercentage
  );

  const todaySteps = useAppStore((state) => state.todaySteps);
  const setTodaySteps = useAppStore((state) => state.setTodaySteps);

  const [report, setReport] = useState<ActivityReport>();
  const [latestBmi, setLatestBmi] = useState<BmiLog>();
  const [upcoming, setUpcoming] = useState<UpcomingCalendarItem>();
  const [recommendedPlan, setRecommendedPlan] = useState<WorkoutPlan>();

  const loadTodaySteps = useCallback(
    async (requestPermission: boolean) => {
      try {
        const result = await syncStepSummary({
          range: "weekly",
          requestPermission,
        });

        if (result.ok) {
          setTodaySteps(result.summary.todaySteps);
        }
      } catch {
        // Keep the existing step value if the health provider cannot be read.
      }
    },
    [setTodaySteps]
  );

  useFocusEffect(
    useCallback(() => {
      // Request health provider permission when Dashboard is first opened.
      void loadTodaySteps(true);

      getActivityReport({ range: "weekly" })
        .then(setReport)
        .catch(() => undefined);

      getBmiHistory({ limit: 1 })
        .then(({ items }) => setLatestBmi(items[0]))
        .catch(() => undefined);

      getUpcoming()
        .then((items) => setUpcoming(items[0]))
        .catch(() => undefined);

      getRecommendedWorkouts()
        .then((data) => setRecommendedPlan(data.plans[0]))
        .catch(() => undefined);
    }, [loadTodaySteps])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextState) => {
        if (nextState === "active") {
          // Permission should already have been granted, so refresh silently.
          void loadTodaySteps(false);
        }
      }
    );

    return () => subscription.remove();
  }, [loadTodaySteps]);

  return (
    <ScrollView
      className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
      contentContainerClassName="px-5 pb-32 pt-5"
    >
      <View className="mb-5 flex-row items-center justify-between">
        <View className="h-11 w-11" />

        <View className="flex-1 items-center px-2">
          <Image
            source={require("../../assets/images/fitnerve-full.png")}
            resizeMode="contain"
            style={{ width: "100%", height: 44, maxWidth: 260 }}
          />
        </View>

        <Pressable
          onPress={() => navigation.navigate("Notifications")}
          className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-soft shadow-slate-900/5"
        >
          <MaterialCommunityIcons
            name="bell-outline"
            size={22}
            color="#0F172A"
          />
        </Pressable>
      </View>

      <LinearGradient
        colors={gradients.hero}
        className="rounded-[34px] px-6 py-6 shadow-card shadow-slate-950/15"
      >
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-sm font-medium text-sky-100">
              Good Morning
            </Text>

            <Text className="mt-1 text-[30px] font-bold tracking-tight text-white">
              {profileName} 👋
            </Text>

            <Text className="mt-3 text-sm leading-6 text-sky-100">
              Transform Your Fitness Journey with one focused session, one
              clean meal, and one better habit today.
            </Text>
          </View>

          <ProgressRing percentage={progressPercentage} />
        </View>

        <View className="mt-5 flex-row rounded-[26px] bg-white/10 p-4">
          <View className="flex-1">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">
              Upcoming
            </Text>

            <Text
              className="mt-2 text-lg font-semibold text-white"
              numberOfLines={1}
            >
              {upcoming ? upcoming.title : "No upcoming sessions"}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">
              Coach
            </Text>

            <Text
              className="mt-2 text-lg font-semibold text-white"
              numberOfLines={1}
            >
              {upcoming?.coach ?? "—"}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <SectionHeader
        title="Today's Stats"
        subtitle="Your live wellness snapshot"
        onViewAll={() => navigation.navigate("Activity")}
      />

      <View className="mb-3 flex-row">
        <StatCard
          label="Steps"
          value={todaySteps.toLocaleString()}
        />

        <StatCard
          label="Calories"
          value={
            report ? report.totals.calories.toLocaleString() : "—"
          }
        />
      </View>

      <View className="mb-6 flex-row">
        <StatCard
          label="Active Min"
          value={
            report ? String(report.totals.activeMinutes) : "—"
          }
        />

        <StatCard
          label="BMI"
          value={
            latestBmi
              ? Number(latestBmi.bmi).toFixed(1)
              : "—"
          }
        />
      </View>

      <SectionHeader
        title="Quick Actions"
        subtitle="Daily tools and high-value shortcuts"
      />

      <View className="mb-2 flex-row flex-wrap justify-between">
        {[
          {
            title: "BMI",
            subtitle: latestBmi
              ? `${Number(latestBmi.bmi).toFixed(1)} ${latestBmi.category}`
              : "Calculate now",
            icon: "scale-bathroom",
            action: () => navigation.navigate("BMICalculator"),
            bg: "bg-orange-50",
            color: "#F97316",
          },
          {
            title: "Calories",
            subtitle: "Calculate targets",
            icon: "fire",
            action: () => navigation.navigate("CalorieCalculator"),
            bg: "bg-rose-50",
            color: "#EF4444",
          },
          {
            title: "Progress",
            subtitle: "View trends",
            icon: "chart-line",
            action: () => navigation.navigate("ProgressTracker"),
            bg: "bg-emerald-50",
            color: "#22C55E",
          },
          {
            title: "Coach",
            subtitle: upcoming
              ? new Date(upcoming.scheduledAt).toLocaleString()
              : "Find a coach",
            icon: "account-heart",
            action: () => navigation.navigate("Coaches"),
            bg: "bg-sky-50",
            color: "#0EA5E9",
          },
          {
            title: "Activity",
            subtitle: `${todaySteps.toLocaleString()} steps`,
            icon: "run",
            action: () => navigation.navigate("Activity"),
            bg: "bg-violet-50",
            color: "#7C3AED",
          },
          {
            title: "Learn",
            subtitle: "Blogs & tips",
            icon: "book-open-variant",
            action: () => navigation.navigate("Content"),
            bg: "bg-amber-50",
            color: "#D97706",
          },
        ].map((item) => (
          <Pressable
            key={item.title}
            className="mb-4 w-[48%] tablet:w-[31%] rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5"
            onPress={item.action}
          >
            <View
              className={`mb-4 w-12 items-center rounded-[18px] py-3 ${item.bg}`}
            >
              <MaterialCommunityIcons
                name={item.icon as any}
                size={20}
                color={item.color}
              />
            </View>

            <Text className="text-lg font-bold text-text">
              {item.title}
            </Text>

            <Text
              className="mt-1 text-sm leading-5 text-muted"
              numberOfLines={1}
            >
              {item.subtitle}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() =>
          recommendedPlan &&
          navigation.navigate("WorkoutDetails", {
            workoutId: recommendedPlan.id,
          })
        }
        className="mb-6 rounded-[32px] bg-panel px-5 py-5 shadow-card shadow-slate-950/15"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">
              Today&apos;s Workout
            </Text>

            <Text
              className="mt-2 text-2xl font-bold text-white"
              numberOfLines={1}
            >
              {recommendedPlan?.title ?? "No plan yet"}
            </Text>
          </View>

          {recommendedPlan ? (
            <View className="rounded-full bg-white/15 px-4 py-2">
              <Text className="text-sm font-semibold text-white">
                {recommendedPlan.duration}
              </Text>
            </View>
          ) : null}
        </View>

        {recommendedPlan?.description ? (
          <Text className="mt-3 text-sm leading-6 text-sky-100">
            {recommendedPlan.description}
          </Text>
        ) : null}
      </Pressable>

      <SectionHeader
        title="Recent Activity Feed"
        subtitle="Latest wins and updates"
      />

      {(report?.recentActivity ?? []).map((item, index) => (
        <View
          key={`${item}-${index}`}
          className="mb-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5"
        >
          <Text className="text-sm leading-6 text-slate-700">
            {item}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

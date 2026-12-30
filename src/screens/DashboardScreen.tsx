import { useCallback, useEffect, useState } from "react";
import { AppState, Image, Linking, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp, useFocusEffect, useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";
import { RootStackParamList, MainTabParamList } from "@/types/navigation";
import { ProgressRing } from "@/components/ProgressRing";
import { StatCard } from "@/components/StatCard";
import { SectionHeader } from "@/components/SectionHeader";
import { gradients } from "@/theme/gradients";
import { useAppStore } from "@/store/appStore";
import { getActivityReport, type ActivityReport } from "@/services/activity.service";
import { getBmiHistory, type BmiLog } from "@/services/bmi.service";
import { getUpcoming, type UpcomingCalendarItem } from "@/services/calendar.service";
import { getRecommendedWorkouts, type WorkoutPlan } from "@/services/workout.service";
import { syncHealthConnectStepSummary } from "@/services/healthConnect.service";
import { getAppointments, type Appointment } from "@/services/appointment.service";
import { formatSessions, getMembership, type MembershipStatus } from "@/services/package.service";
import { getUnreadNotificationCount } from "@/services/notification.service";
import { planColors } from "@/utils/planColor";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

const WEEKLY_WORKOUT_GOAL = 5;

// Follows the device clock instead of always saying "Good Morning".
function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function membershipSummary(membership: MembershipStatus | null) {
  if (!membership) return "Choose a plan with 1:1 coaching";
  if (membership.status !== "ACTIVE") return `Your ${membership.package.name} plan has ended. Renew it`;
  const { sessionsLeft } = membership;
  return `${membership.package.name}${membership.source === "TRIAL" ? " trial" : ""} · ${sessionsLeft == null
    ? `until ${new Date(membership.endsAt).toLocaleDateString()}` : `${formatSessions(sessionsLeft)} left`}`;
}

function formatSessionTime(iso: string) {
  return new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function DashboardHeader({ onPressNotifications }: { onPressNotifications: () => void }) {
  const unreadNotifications = useAppStore((state) => state.unreadNotificationCount);
  const setUnreadNotifications = useAppStore((state) => state.setUnreadNotificationCount);
  useFocusEffect(useCallback(() => {
    let active = true;
    const refreshCount = () => getUnreadNotificationCount().then((count) => {
      if (active) setUnreadNotifications(count);
    }).catch(() => undefined);
    void refreshCount();
    const timer = setInterval(refreshCount, 30000);
    return () => { active = false; clearInterval(timer); };
  }, []));

  return (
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
        onPress={onPressNotifications}
        className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-soft shadow-slate-900/5"
      >
        <MaterialCommunityIcons name="bell-outline" size={22} color="#0F172A" />
        {unreadNotifications > 0 ? (
          <View className="absolute right-0 top-0 min-w-[18px] items-center rounded-full bg-red-500 px-1">
            <Text className="text-[10px] font-bold text-white">{unreadNotifications > 99 ? "99+" : unreadNotifications}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const role = useAppStore((state) => state.authUser?.role ?? "USER");

  if (role === "COACH") {
    return <CoachDashboard navigation={navigation} />;
  }

  return <MemberDashboard navigation={navigation} />;
}

function CoachDashboard({ navigation }: { navigation: Nav }) {
  const profileName = useAppStore((state) => state.profile.name);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshDashboard = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const { items } = await getAppointments();
      setAppointments(items);
    } finally { setIsRefreshing(false); }
  }, []);

  useFocusEffect(
    useCallback(() => {
      getAppointments()
        .then(({ items }) => setAppointments(items))
        .catch(() => undefined)
        .finally(() => setIsLoadingAppointments(false));
    }, [])
  );

  const now = Date.now();
  const upcomingSessions = appointments
    .filter((a) => new Date(a.scheduledAt).getTime() >= now && a.status !== "CANCELLED" && a.status !== "COMPLETED")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 3);

  const quickActions = [
    { title: "Coach Profile", subtitle: "Bio, specialties & availability", icon: "account-heart", action: () => navigation.navigate("CoachProfile"), bg: "bg-sky-50", color: "#0EA5E9" },
    { title: "Assign Workouts", subtitle: "Single or full weeks", icon: "dumbbell", action: () => navigation.navigate("AssignWorkout"), bg: "bg-blue-50", color: "#2563EB" },
    { title: "Messages", subtitle: "Reply to clients", icon: "chat-processing", action: () => navigation.navigate("Chat"), bg: "bg-violet-50", color: "#7C3AED" },
    { title: "Schedule", subtitle: "Set up client sessions", icon: "calendar-plus", action: () => navigation.navigate("ScheduleSession"), bg: "bg-emerald-50", color: "#059669" },
    { title: "Learn", subtitle: "Blogs & tips", icon: "book-open-variant", action: () => navigation.navigate("Content"), bg: "bg-amber-50", color: "#D97706" }
  ];

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshDashboard} />} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
      <DashboardHeader onPressNotifications={() => navigation.navigate("Notifications")} />

      <LinearGradient colors={gradients.hero} className="rounded-[34px] px-6 py-6 shadow-card shadow-slate-950/15">
        <Text className="text-sm font-medium text-sky-100">{`${greeting()}, Coach`}</Text>
        <Text className="mt-1 text-[30px] font-bold tracking-tight text-white">{profileName} 👋</Text>
        <Text className="mt-3 text-sm leading-6 text-sky-100">
          Here&apos;s your schedule and client tools — keep sessions on track and your profile up to date.
        </Text>
      </LinearGradient>

      <SectionHeader title="Quick Actions" subtitle="Manage your coaching practice" />
      <View className="mb-2 flex-row flex-wrap justify-between">
        {quickActions.map((item) => (
          <Pressable key={item.title} className="mb-4 w-[48%] tablet:w-[31%] rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5" onPress={item.action}>
            <View className={`mb-4 w-12 items-center rounded-[18px] py-3 ${item.bg}`}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={item.color} />
            </View>
            <Text className="text-lg font-bold text-text">{item.title}</Text>
            <Text className="mt-1 text-sm leading-5 text-muted" numberOfLines={1}>{item.subtitle}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader
        title="Upcoming Sessions"
        subtitle="Your next client bookings"
        actionLabel="View all"
        onPressAction={() => navigation.navigate("Appointments")}
      />
      {!isLoadingAppointments && upcomingSessions.length === 0 ? (
        <View className="mb-6 items-center rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-700">No upcoming sessions booked yet.</Text>
        </View>
      ) : (
        upcomingSessions.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => navigation.navigate("Appointments")}
            className="mb-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5"
          >
            <Text className="text-base font-semibold text-text">{item.title}</Text>
            <Text className="mt-1 text-sm text-muted">
              {`${item.user.fullName} • ${formatSessionTime(item.scheduledAt)}`}
            </Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

function MemberDashboard({ navigation }: { navigation: Nav }) {
  const profileName = useAppStore((state) => state.profile.name);
  const todaySteps = useAppStore((state) => state.todaySteps);
  const setTodaySteps = useAppStore((state) => state.setTodaySteps);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [report, setReport] = useState<ActivityReport>();
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [latestBmi, setLatestBmi] = useState<BmiLog>();
  const [upcoming, setUpcoming] = useState<UpcomingCalendarItem>();
  const [recommendedPlan, setRecommendedPlan] = useState<WorkoutPlan>();
  const workoutsCompleted = report?.totals.workoutsCompleted ?? 0;
  const progressPercentage = Math.min(100, Math.round((workoutsCompleted / WEEKLY_WORKOUT_GOAL) * 100));
  const todayReport = report?.dailyBreakdown.find((day) => day.date === new Date().toISOString().slice(0, 10));

  const loadTodaySteps = useCallback(
    async (requestPermission: boolean) => {
      const result = await syncHealthConnectStepSummary({ range: "weekly", requestPermission });

      if (result.ok) {
        setTodaySteps(result.summary.todaySteps);
      }
    },
    [setTodaySteps]
  );

  const refreshDashboard = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await loadTodaySteps(false);
      const [activity, bmi, upcomingItems, recommended] = await Promise.all([
        getActivityReport({ range: "weekly" }),
        getBmiHistory({ limit: 1 }),
        getUpcoming(),
        getRecommendedWorkouts()
      ]);
      setReport(activity);
      setLatestBmi(bmi.items[0]);
      setUpcoming(upcomingItems.find((item) => item.type === "APPOINTMENT") ?? upcomingItems[0]);
      setRecommendedPlan(recommended.plans[0]);
    } catch { /* retain cached values when a refresh is temporarily offline */ }
    finally { setIsRefreshing(false); }
  }, [loadTodaySteps]);

  useFocusEffect(
    useCallback(() => {
      void loadTodaySteps(false).then(() => getActivityReport({ range: "weekly" }).then(setReport)).catch(() => undefined);
      getBmiHistory({ limit: 1 }).then(({ items }) => setLatestBmi(items[0])).catch(() => undefined);
      getUpcoming()
        .then((items) => setUpcoming(items.find((item) => item.type === "APPOINTMENT") ?? items[0]))
        .catch(() => undefined);
      getMembership().then(setMembership).catch(() => undefined);
      getRecommendedWorkouts().then((data) => setRecommendedPlan(data.plans[0])).catch(() => undefined);
    }, [loadTodaySteps])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void loadTodaySteps(false);
      }
    });

    return () => subscription.remove();
  }, [loadTodaySteps]);

  return (
    <View className="flex-1 bg-background">
    <ScrollView refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshDashboard} />} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
      <DashboardHeader onPressNotifications={() => navigation.navigate("Notifications")} />
      <LinearGradient colors={gradients.hero} className="rounded-[34px] px-6 py-6 shadow-card shadow-slate-950/15">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-sm font-medium text-sky-100">{greeting()}</Text>
            <Text className="mt-1 text-[30px] font-bold tracking-tight text-white">{profileName} 👋</Text>
            <Text className="mt-3 text-sm leading-6 text-sky-100">Transform Your Fitness Journey with one focused session, one clean meal, and one better habit today.</Text>
          </View>
          <View className="items-center">
            <ProgressRing percentage={progressPercentage} />
            <Text className="mt-1 text-[10px] font-semibold text-sky-100">{workoutsCompleted}/{WEEKLY_WORKOUT_GOAL} this week</Text>
          </View>
        </View>
        <View className="mt-5 flex-row rounded-[26px] bg-white/10 p-4">
          <View className="flex-1">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Upcoming</Text>
            <Text className="mt-2 text-lg font-semibold text-white" numberOfLines={1}>
              {upcoming ? upcoming.title : "No upcoming sessions"}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Coach</Text>
            <Text className="mt-2 text-lg font-semibold text-white" numberOfLines={1}>
              {upcoming?.coach ?? "—"}
            </Text>
          </View>
        </View>
        {upcoming?.type === "APPOINTMENT" && upcoming.meetingLink ? (
          <Pressable
            onPress={() => upcoming.meetingLink && Linking.openURL(upcoming.meetingLink).catch(() => undefined)}
            accessibilityRole="link"
            className="mt-3 flex-row items-center justify-center rounded-[20px] bg-white px-4 py-3"
          >
            <MaterialCommunityIcons name="video-outline" size={18} color="#047857" />
            <Text className="ml-2 text-sm font-bold text-emerald-700">Join session</Text>
          </Pressable>
        ) : null}
      </LinearGradient>

      <Pressable
        onPress={() => navigation.navigate("Packages")}
        className="mt-4 flex-row items-center justify-between rounded-[26px] border border-primary/20 bg-white p-4 shadow-soft shadow-slate-900/5"
      >
        {membership ? <View className="mr-3 h-10 w-2 rounded-full" style={{ backgroundColor: planColors(membership.package.color).background }} /> : null}
        <View className="flex-1 pr-3">
          <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-primary">Membership</Text>
          <Text className="mt-1 text-base font-semibold text-text">{membershipSummary(membership)}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color="#2563EB" />
      </Pressable>

      <SectionHeader
        title="Today's Stats"
        subtitle="Steps, calories, and active minutes; activity values may be estimated from steps"
        onPressAction={() => navigation.navigate("Activity")}
        actionBelow
      />
      <View className="mb-3 flex-row">
        <StatCard label="Steps Today" value={todaySteps.toLocaleString()} />
        <StatCard
          label="Calories Today"
          value={(todayReport?.activityCalories ?? 0).toLocaleString()}
          detail="From steps only"
        />
      </View>
      <View className="mb-6 flex-row">
        <StatCard label="Active Min" value={report ? String(report.totals.activeMinutes) : "—"} />
        <StatCard label="BMI" value={latestBmi ? Number(latestBmi.bmi).toFixed(1) : "—"} />
      </View>

      <SectionHeader title="Quick Actions" subtitle="Daily tools and high-value shortcuts" />
      <View className="mb-2 flex-row flex-wrap justify-between">
        {[
          { title: "BMI", subtitle: latestBmi ? `${Number(latestBmi.bmi).toFixed(1)} ${latestBmi.category}` : "Calculate now", icon: "scale-bathroom", action: () => navigation.navigate("BMICalculator"), bg: "bg-orange-50", color: "#F97316" },
          { title: "Calories", subtitle: "Calculate targets", icon: "fire", action: () => navigation.navigate("CalorieCalculator"), bg: "bg-rose-50", color: "#EF4444" },
          { title: "Progress", subtitle: "View trends", icon: "chart-line", action: () => navigation.navigate("ProgressTracker"), bg: "bg-emerald-50", color: "#22C55E" },
          { title: "Coach", subtitle: upcoming ? formatSessionTime(upcoming.scheduledAt) : "Find a coach", icon: "account-heart", action: () => navigation.navigate("Coaches"), bg: "bg-sky-50", color: "#0EA5E9" },
          { title: "Activity", subtitle: `${todaySteps.toLocaleString()} steps`, icon: "run", action: () => navigation.navigate("Activity"), bg: "bg-violet-50", color: "#7C3AED" },
          { title: "Learn", subtitle: "Blogs & tips", icon: "book-open-variant", action: () => navigation.navigate("Content"), bg: "bg-amber-50", color: "#D97706" }
        ].map((item) => (
          <Pressable key={item.title} className="mb-4 w-[48%] tablet:w-[31%] rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5" onPress={item.action}>
            <View className={`mb-4 w-12 items-center rounded-[18px] py-3 ${item.bg}`}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={item.color} />
            </View>
            <Text className="text-lg font-bold text-text">{item.title}</Text>
            <Text className="mt-1 text-sm leading-5 text-muted" numberOfLines={1}>{item.subtitle}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => recommendedPlan && navigation.navigate("WorkoutDetails", { workoutId: recommendedPlan.id })}
        className="mb-6 rounded-[32px] bg-panel px-5 py-5 shadow-card shadow-slate-950/15"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Today&apos;s Workout</Text>
            <Text className="mt-2 text-2xl font-bold text-white" numberOfLines={1}>{recommendedPlan?.title ?? "No plan yet"}</Text>
          </View>
          {recommendedPlan ? (
            <View className="rounded-full bg-white/15 px-4 py-2">
              <Text className="text-sm font-semibold text-white">{recommendedPlan.duration}</Text>
            </View>
          ) : null}
        </View>
        {recommendedPlan?.description ? (
          <Text className="mt-3 text-sm leading-6 text-sky-100">{recommendedPlan.description}</Text>
        ) : null}
      </Pressable>

      <SectionHeader
        title="Recent Activity Feed"
        subtitle="Latest wins and updates"
        actionLabel="View all"
        onPressAction={() => navigation.navigate("ActivityFeed")}
      />
      {(report?.recentActivity ?? []).slice(0, 5).map((item, index) => (
        <View key={`${item}-${index}`} className="mb-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-sm leading-6 text-slate-700">{item}</Text>
        </View>
      ))}
    </ScrollView>
      <Pressable
        onPress={() => navigation.navigate("Packages")}
        accessibilityRole="button"
        accessibilityLabel="Book Appointment"
        style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}
        className="absolute bottom-5 right-5 flex-row items-center rounded-full bg-primary px-5 py-4 shadow-card shadow-slate-900/20"
      >
        <MaterialCommunityIcons name="calendar-month" size={18} color="#FFFFFF" />
        <Text className="ml-2 text-sm font-semibold text-white">Book Appointment</Text>
      </Pressable>
    </View>
  );
}

import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CompositeNavigationProp, useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import dashboard from "@/mocks/dashboard.json";
import { RootStackParamList, MainTabParamList } from "@/types/navigation";
import { ProgressRing } from "@/components/ProgressRing";
import { StatCard } from "@/components/StatCard";
import { SectionHeader } from "@/components/SectionHeader";
import { gradients } from "@/theme/gradients";
import { useAppStore } from "@/store/appStore";

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const profileName = useAppStore((state) => state.profile.name);
  const progressPercentage = useAppStore((state) => state.progressPercentage);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <View className="mb-5 items-center justify-center">
        <Image
          source={require("../../assets/images/fitnerve-full.png")}
          resizeMode="contain"
          style={{ width: 260, height: 60 }}
        />
      </View>
      <LinearGradient colors={gradients.hero} className="rounded-[34px] px-6 py-6 shadow-card shadow-slate-950/15">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-sm font-medium text-sky-100">Good Morning</Text>
            <Text className="mt-1 text-[30px] font-bold tracking-tight text-white">{profileName} 👋</Text>
            <Text className="mt-3 text-sm leading-6 text-sky-100">Transform Your Fitness Journey with one focused session, one clean meal, and one better habit today.</Text>
          </View>
          <ProgressRing percentage={progressPercentage} />
        </View>
        <View className="mt-5 flex-row rounded-[26px] bg-white/10 p-4">
          <View className="flex-1">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Weekly Goal</Text>
            <Text className="mt-2 text-lg font-semibold text-white">5 of 6 workouts</Text>
          </View>
          <View className="items-end">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Coach</Text>
            <Text className="mt-2 text-lg font-semibold text-white">Rahul Sharma</Text>
          </View>
        </View>
      </LinearGradient>

      <SectionHeader title="Today's Stats" subtitle="Your live wellness snapshot" />
      <View className="mb-3 flex-row">
        <StatCard label="Steps" value={dashboard.stats.steps} />
        <StatCard label="Calories" value={dashboard.stats.calories} />
      </View>
      <View className="mb-6 flex-row">
        <StatCard label="Weight" value={dashboard.stats.weight} />
        <StatCard label="BMI" value={dashboard.stats.bmi} />
      </View>

      <SectionHeader title="Quick Actions" subtitle="Daily tools and high-value shortcuts" />
      <View className="mb-2 flex-row flex-wrap justify-between">
        {[
          { title: "BMI", subtitle: "29.4 Overweight", icon: "scale-bathroom", action: () => navigation.navigate("BMICalculator"), bg: "bg-orange-50", color: "#F97316" },
          { title: "Calories", subtitle: "2,380 Maintenance", icon: "fire", action: () => navigation.navigate("CalorieCalculator"), bg: "bg-rose-50", color: "#EF4444" },
          { title: "Progress", subtitle: "4kg Lost", icon: "chart-line", action: () => navigation.navigate("ProgressTracker"), bg: "bg-emerald-50", color: "#22C55E" },
          { title: "Coach", subtitle: "6:30 PM Session", icon: "account-heart", action: () => navigation.navigate("MainTabs"), bg: "bg-sky-50", color: "#0EA5E9" }
        ].map((item) => (
          <Pressable key={item.title} className="mb-4 w-[48%] rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5" onPress={item.action}>
            <View className={`mb-4 w-12 items-center rounded-[18px] py-3 ${item.bg}`}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={item.color} />
            </View>
            <Text className="text-lg font-bold text-text">{item.title}</Text>
            <Text className="mt-1 text-sm leading-5 text-muted">{item.subtitle}</Text>
          </Pressable>
        ))}
      </View>

      <View className="mb-6 rounded-[32px] bg-panel px-5 py-5 shadow-card shadow-slate-950/15">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-sky-100">Today&apos;s Workout</Text>
            <Text className="mt-2 text-2xl font-bold text-white">Upper Body Power</Text>
          </View>
          <View className="rounded-full bg-white/15 px-4 py-2">
            <Text className="text-sm font-semibold text-white">45 min</Text>
          </View>
        </View>
        <Text className="mt-3 text-sm leading-6 text-sky-100">Focused chest, back, and shoulders with tempo-based strength sets for visible progression.</Text>
      </View>

      <SectionHeader title="Recent Activity Feed" subtitle="Latest wins and updates" />
      {dashboard.activities.map((item) => (
        <View key={item} className="mb-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-sm leading-6 text-slate-700">{item}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

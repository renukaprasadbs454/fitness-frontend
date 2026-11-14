import { Linking, RefreshControl, ScrollView, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import { ProfileCard } from "@/components/ProfileCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { RootStackParamList } from "@/types/navigation";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { notify } from "@/utils/alerts";
import { getMyCoachProfile, type Coach } from "@/services/coach.service";
import { getAppointments } from "@/services/appointment.service";
import { getActivityReport } from "@/services/activity.service";
import appConfig from "../../app.json";

const userSettings = ["Membership Plans", "Notifications", "Privacy", "Terms of Service", "Payment Methods", "Help Center"];
const coachSettings = ["Notifications", "Privacy", "Terms of Service", "Help Center"];

const SETTINGS_ICON: Record<string, { icon: keyof typeof MaterialCommunityIcons.glyphMap; bg: string; color: string }> = {
  "Membership Plans": { icon: "star-outline", bg: "bg-blue-50", color: "#2563EB" },
  Notifications: { icon: "bell-outline", bg: "bg-sky-50", color: "#0EA5E9" },
  Privacy: { icon: "shield-lock-outline", bg: "bg-emerald-50", color: "#22C55E" },
  "Terms of Service": { icon: "book-open-variant", bg: "bg-amber-50", color: "#D97706" },
  "Payment Methods": { icon: "credit-card-outline", bg: "bg-violet-50", color: "#7C3AED" },
  "Payout Details": { icon: "bank-outline", bg: "bg-violet-50", color: "#7C3AED" },
  "Help Center": { icon: "help-circle-outline", bg: "bg-amber-50", color: "#D97706" }
};

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const logout = useAppStore((state) => state.logout);
  const profile = useAppStore((state) => state.profile);
  const refreshProfile = useAppStore((state) => state.refreshProfile);
  const role = useAppStore((state) => state.authUser?.role ?? "USER");
  const isCoach = role === "COACH";
  const assignedCoach = useAppStore((state) => state.authUser?.assignedCoach as { id: string; user?: { fullName?: string } } | null | undefined);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [coachProfile, setCoachProfile] = useState<Coach>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Real numbers only: completed coaching sessions and days with logged activity this month.
  const [stats, setStats] = useState<{ sessions: number | null; activeDays: number | null }>({ sessions: null, activeDays: null });

  useFocusEffect(
    useCallback(() => {
      refreshProfile();

      if (isCoach) {
        getMyCoachProfile().then(setCoachProfile).catch(() => undefined);
      } else {
        getAppointments({ status: "COMPLETED", limit: 1 })
          .then(({ items, meta }) => setStats((current) => ({ ...current, sessions: meta?.total ?? items.length })))
          .catch(() => undefined);
        getActivityReport({ range: "monthly" })
          .then((report) => setStats((current) => ({ ...current, activeDays: report.daysLogged })))
          .catch(() => undefined);
      }
    }, [refreshProfile, isCoach])
  );

  const refreshProfileData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
      if (isCoach) setCoachProfile(await getMyCoachProfile());
      else {
        const [completed, activity] = await Promise.all([getAppointments({ status: "COMPLETED", limit: 1 }), getActivityReport({ range: "monthly" })]);
        setStats({ sessions: completed.meta?.total ?? completed.items.length, activeDays: activity.daysLogged });
      }
    } finally { setIsRefreshing(false); }
  }, [refreshProfile, isCoach]);

  const settings = isCoach ? coachSettings : userSettings;
  const achievements = [
    stats.sessions ? `${stats.sessions} coaching session${stats.sessions === 1 ? "" : "s"} completed` : null,
    stats.activeDays ? `${stats.activeDays} active day${stats.activeDays === 1 ? "" : "s"} this month` : null
  ].filter((item): item is string => Boolean(item));

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshProfileData} />} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-6 text-3xl font-bold tracking-tight text-text">Profile</Text>
      {isCoach ? (
        <CoachProfileCard
          name={profile.name}
          username={profile.username}
          coach={coachProfile}
          profileImageUri={profile.profileImageUri}
          onEdit={() => navigation.navigate("CoachProfile")}
        />
      ) : (
        <ProfileCard
          name={profile.name}
          username={profile.username}
          goal={profile.goalSummary}
          weight={profile.weight}
          height={profile.height}
          profileImageUri={profile.profileImageUri}
          onEdit={() => navigation.navigate("EditProfile")}
        />
      )}

      {!isCoach && assignedCoach ? (
        <>
          <SectionHeader title="Your Coach" />
          <Pressable
            onPress={() => navigation.navigate("CoachDetail", { coachId: assignedCoach.id })}
            className="mb-3 flex-row items-center justify-between rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5"
          >
            <View className="flex-row items-center">
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-[14px] bg-emerald-50">
                <MaterialCommunityIcons name="account-heart" size={18} color="#059669" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-slate-900">{assignedCoach.user?.fullName ?? "Your coach"}</Text>
                <Text className="mt-0.5 text-xs text-muted">View profile, message, or report a problem</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
          </Pressable>
        </>
      ) : null}

      {isCoach ? null : (
        <>
          <SectionHeader title="Progress Statistics" onPressAction={() => navigation.navigate("ProgressTracker")} />
          <View className="mb-3 flex-row">
            <View className="mr-3 flex-1 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
              <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-muted">Sessions</Text>
              <Text className="mt-2 text-2xl font-bold text-text">{stats.sessions ?? "—"}</Text>
            </View>
            <View className="flex-1 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
              <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-muted">Active days</Text>
              <Text className="mt-2 text-2xl font-bold text-text">{stats.activeDays ?? "—"}</Text>
            </View>
          </View>

          <SectionHeader title="Achievements" />
          {achievements.length ? (
            achievements.map((item) => (
              <View key={item} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
                <Text className="text-sm font-medium text-slate-700">{item}</Text>
              </View>
            ))
          ) : (
            <View className="mb-3 rounded-[26px] border border-dashed border-border bg-white p-4">
              <Text className="text-sm text-slate-500">Complete a coaching session or log some activity to earn your first achievement.</Text>
            </View>
          )}
        </>
      )}

      <SectionHeader title="Settings" />
      {settings.map((item) => {
        const config = SETTINGS_ICON[item];
        return (
          <Pressable
            key={item}
            onPress={() => {
              if (item === "Membership Plans") navigation.navigate("Packages");
              else if (item === "Notifications") navigation.navigate("Notifications");
              else if (item === "Privacy") navigation.navigate("Privacy");
              else if (item === "Terms of Service") navigation.navigate("Privacy");
              else if (item === "Payment Methods") navigation.navigate("PaymentMethods");
              else if (item === "Help Center") navigation.navigate("HelpCenter");
            }}
            className="mb-3 flex-row items-center justify-between rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5"
          >
            <View className="flex-row items-center">
              {config ? (
                <View className={`mr-3 h-10 w-10 items-center justify-center rounded-[14px] ${config.bg}`}>
                  <MaterialCommunityIcons name={config.icon} size={18} color={config.color} />
                </View>
              ) : null}
              <Text className="text-sm text-slate-700">{item}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
          </Pressable>
        );
      })}

      <PrimaryButton
        title="Logout"
        loading={isSigningOut}
        onPress={async () => {
          setIsSigningOut(true);

          try {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: "Login" }]
            });
          } finally {
            setIsSigningOut(false);
          }
        }}
      />
      {/* Lets anyone check at a glance which build is installed on a phone. */}
      <Text className="mt-4 text-center text-xs text-slate-400">{`FitNerve v${appConfig.expo.version}`}</Text>
    </ScrollView>
  );
}

type CoachProfileCardProps = {
  name: string;
  username?: string;
  coach?: Coach;
  profileImageUri?: string;
  onEdit: () => void;
};

function CoachProfileCard({ name, username, coach, profileImageUri, onEdit }: CoachProfileCardProps) {
  return (
    <LinearGradient colors={["#0D1B2A", "#1D4ED8", "#06B6D4"]} className="rounded-[32px] p-5 shadow-card shadow-slate-900/10">
      <Pressable
        onPress={onEdit}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.96 : 1 }]
        })}
        className="absolute right-5 top-5 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/15"
      >
        <MaterialCommunityIcons name="pencil-outline" size={18} color="#FFFFFF" />
      </Pressable>
      <View className="mb-4 h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white/15">
        {profileImageUri ? (
          <Image source={{ uri: profileImageUri }} className="h-full w-full" contentFit="cover" transition={150} />
        ) : (
          <MaterialCommunityIcons name="account" size={28} color="#FFFFFF" />
        )}
      </View>
      <View className="flex-row items-center">
        <Text className="text-2xl font-bold text-white">{name}</Text>
        <View className="ml-2 rounded-full bg-white/20 px-3 py-1">
          <Text className="text-xs font-semibold uppercase tracking-[1px] text-white">Coach</Text>
        </View>
      </View>
      {username ? <Text className="text-sm text-sky-200">{`@${username}`}</Text> : null}
      <Text className="mt-1 text-sm text-sky-100" numberOfLines={2}>
        {coach?.bio?.trim() ? coach.bio : "Add a bio so clients know your coaching style."}
      </Text>
      <View className="mt-5 flex-row flex-wrap">
        {coach?.specialties?.length ? (
          coach.specialties.slice(0, 4).map((specialty) => (
            <View key={specialty} className="mb-2 mr-2 rounded-full bg-white/15 px-3 py-2">
              <Text className="text-xs font-semibold text-white">{specialty}</Text>
            </View>
          ))
        ) : (
          <View className="mb-2 mr-2 rounded-full bg-white/15 px-3 py-2">
            <Text className="text-xs font-semibold text-white">No specialties yet</Text>
          </View>
        )}
      </View>
      <View className="mt-2 flex-row rounded-[22px] bg-white/10 p-4">
        <View className="mr-3 flex-1">
          <Text className="text-xs uppercase tracking-wide text-sky-100">Experience</Text>
          <Text className="mt-1 text-lg font-semibold text-white">
            {coach?.experienceYears != null ? `${coach.experienceYears} yrs` : "—"}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs uppercase tracking-wide text-sky-100">Status</Text>
          <Text className="mt-1 text-lg font-semibold text-white">
            {coach ? (coach.isAcceptingClients ? "Open" : "Full") : "—"}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { RootStackParamList } from "@/types/navigation";
import { getCoachById, type Coach } from "@/services/coach.service";
import { createRoom } from "@/services/chat.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Route = RouteProp<RootStackParamList, "CoachDetail">;
type Nav = NativeStackNavigationProp<RootStackParamList, "CoachDetail">;

const DAY_LABELS: Record<string, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday"
};

export function CoachDetailScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const [coach, setCoach] = useState<Coach>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const isCoach = useAppStore((state) => state.authUser?.role === "COACH");

  useEffect(() => {
    getCoachById(route.params.coachId)
      .then(setCoach)
      .catch((err) => setError(getAuthErrorMessage(err, "Unable to load this coach.")))
      .finally(() => setIsLoading(false));
  }, [route.params.coachId]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#2563EB" />
      </SafeAreaView>
    );
  }

  if (!coach) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
        <BackButton />
        <View className="flex-1 items-center justify-center px-5">
          <Text className="text-base text-muted">{error ?? "Coach not found."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="text-3xl font-bold tracking-tight text-text">{coach.user.fullName}</Text>
        {coach.experienceYears ? (
          <Text className="mt-1 text-sm text-muted">{coach.experienceYears} years experience</Text>
        ) : null}
        {coach.bio ? <Text className="mt-4 text-sm leading-6 text-slate-700">{coach.bio}</Text> : null}

        {coach.specialties.length > 0 ? (
          <>
            <SectionHeader title="Specialties" />
            <View className="mb-4 flex-row flex-wrap">
              {coach.specialties.map((s) => (
                <View key={s} className="mb-2 mr-2 rounded-full bg-slate-100 px-4 py-2">
                  <Text className="text-sm text-slate-700">{s}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <SectionHeader title="Availability" />
        {coach.availability.filter((a) => a.isActive).length > 0 ? (
          coach.availability
            .filter((a) => a.isActive)
            .map((slot) => (
              <View key={slot.id} className="mb-3 flex-row justify-between rounded-[20px] bg-white p-4 shadow-soft shadow-slate-900/5">
                <Text className="text-sm font-semibold text-slate-800">{DAY_LABELS[slot.dayOfWeek] ?? slot.dayOfWeek}</Text>
                <Text className="text-sm text-slate-600">{slot.startTime} – {slot.endTime}</Text>
              </View>
            ))
        ) : (
          <Text className="mb-4 text-sm text-muted">No availability listed yet.</Text>
        )}

        {isCoach ? null : (
          <View className="mt-4">
            <PrimaryButton title="Book Appointment" onPress={() => navigation.navigate("Booking", { coachId: coach.id })} />
          </View>
        )}
        <View className="mt-3">
          <PrimaryButton
            title="Message"
            onPress={async () => {
              await createRoom(coach.id).catch(() => undefined);
              navigation.navigate("MainTabs", { screen: "Chat" });
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { useCallback, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { RootStackParamList } from "@/types/navigation";
import { getCoachById, type Coach } from "@/services/coach.service";
import { createRoom } from "@/services/chat.service";
import { requiresMembership } from "@/services/package.service";
import {
  REPORT_REASONS,
  getFavoriteCoachIds,
  getMyCoachReports,
  reportCoach,
  setCoachFavorite,
  type CoachReport,
  type CoachReportReason
} from "@/services/engagement.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { getAppointments } from "@/services/appointment.service";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { notify } from "@/utils/alerts";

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

const REPORT_STATUS_COPY: Record<CoachReport["status"], string> = {
  OPEN: "Report sent — our team will review it soon.",
  REVIEWING: "Our team is reviewing your report.",
  RESOLVED: "Your report was resolved.",
  DISMISSED: "Your report was reviewed and closed."
};

export function CoachDetailScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const coachId = route.params.coachId;
  const [coach, setCoach] = useState<Coach>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [isFavorite, setIsFavorite] = useState(false);
  const [latestReport, setLatestReport] = useState<CoachReport>();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<CoachReportReason>("UNRESPONSIVE");
  const [details, setDetails] = useState("");
  const [wantsNewCoach, setWantsNewCoach] = useState(true);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const isCoach = useAppStore((state) => state.authUser?.role === "COACH");
  const assignedCoachId = useAppStore((state) => state.authUser?.assignedCoachId as string | undefined);
  const isMyCoach = assignedCoachId === coachId;
  // Chat opens only for a coach you have booked (or completed) a session with, or who is assigned to you.
  const [hasSession, setHasSession] = useState(false);
  const canChat = isMyCoach || hasSession;

  useFocusEffect(
    useCallback(() => {
      getCoachById(coachId)
        .then(setCoach)
        .catch((err) => setError(getAuthErrorMessage(err, "Unable to load this coach.")))
        .finally(() => setIsLoading(false));
      if (!isCoach) {
        getFavoriteCoachIds()
          .then((ids) => setIsFavorite(ids.includes(coachId)))
          .catch(() => undefined);
        getAppointments({ limit: 100 })
          .then(({ items }) => setHasSession(items.some((a) => a.coachId === coachId && a.status !== "CANCELLED")))
          .catch(() => undefined);
        getMyCoachReports()
          .then((reports) => setLatestReport(reports.find((r) => r.coachId === coachId)))
          .catch(() => undefined);
      }
    }, [coachId, isCoach])
  );

  const toggleFavorite = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      const ids = await setCoachFavorite(coachId, next);
      setIsFavorite(ids.includes(coachId));
    } catch (err) {
      setIsFavorite(!next);
      notify("Couldn't update favourites", getAuthErrorMessage(err, "Please try again."));
    }
  };

  const submitReport = async () => {
    setIsSubmittingReport(true);
    try {
      const report = await reportCoach({ coachId, reason, details: details.trim() || undefined, wantsNewCoach });
      setLatestReport(report);
      setReportOpen(false);
      setDetails("");
      notify("Report sent", wantsNewCoach ? "Our team will review it and can move you to a different coach." : "Our team will review it shortly.");
    } catch (err) {
      notify("Couldn't send the report", getAuthErrorMessage(err, "Please try again."));
    } finally {
      setIsSubmittingReport(false);
    }
  };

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

  const reportIsOpen = latestReport && (latestReport.status === "OPEN" || latestReport.status === "REVIEWING");

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-3xl font-bold tracking-tight text-text">{coach.user.fullName}</Text>
            {isMyCoach ? (
              <View className="mt-2 self-start rounded-full bg-emerald-50 px-3 py-1">
                <Text className="text-xs font-semibold text-emerald-700">Your coach</Text>
              </View>
            ) : null}
          </View>
          {isCoach ? null : (
            <Pressable
              onPress={toggleFavorite}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? "Remove from favourites" : "Add to favourites"}
              className="h-12 w-12 items-center justify-center rounded-full bg-white shadow-soft shadow-slate-900/5"
            >
              <MaterialCommunityIcons name={isFavorite ? "star" : "star-outline"} size={24} color={isFavorite ? "#F59E0B" : "#94A3B8"} />
            </Pressable>
          )}
        </View>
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

        {isCoach || (assignedCoachId && assignedCoachId !== coach.id) ? null : (
          <View className="mt-4">
            <PrimaryButton title="Book Appointment" onPress={() => navigation.navigate("Packages", { coachId: coach.id })} />
          </View>
        )}
        {isCoach || (assignedCoachId && assignedCoachId !== coach.id) ? null : canChat ? (
          <View className="mt-3">
            <PrimaryButton
              title="Message"
              onPress={async () => {
                try {
                  const room = await createRoom(coach.id);
                  navigation.navigate("MainTabs", { screen: "Chat", params: { roomId: room.id } });
                } catch (error) {
                  if (requiresMembership(error)) navigation.navigate("Packages");
                  else navigation.navigate("MainTabs", { screen: "Chat" });
                }
              }}
            />
          </View>
        ) : (
          <View className="mt-3 flex-row items-center rounded-2xl bg-slate-100 px-4 py-3.5">
            <MaterialCommunityIcons name="chat-processing-outline" size={18} color="#64748B" />
            <Text className="ml-3 flex-1 text-sm text-slate-600">Chat opens once you book a session with this coach.</Text>
          </View>
        )}

        {isCoach || (assignedCoachId && assignedCoachId !== coach.id) || !canChat ? null : (
          <View className="mt-6 rounded-[24px] border border-border bg-white p-4">
            {latestReport ? (
              <View className="mb-3">
                <Text className="text-sm font-semibold text-slate-800">{REPORT_STATUS_COPY[latestReport.status]}</Text>
                {latestReport.reassignedToCoachName ? (
                  <Text className="mt-1 text-sm text-emerald-700">You've been moved to {latestReport.reassignedToCoachName}.</Text>
                ) : null}
                {latestReport.adminNote ? <Text className="mt-1 text-sm text-slate-600">{latestReport.adminNote}</Text> : null}
              </View>
            ) : null}
            {reportIsOpen ? null : (
              <Pressable onPress={() => setReportOpen(true)} className="flex-row items-center">
                <MaterialCommunityIcons name="flag-outline" size={18} color="#DC2626" />
                <View className="ml-3 flex-1">
                  <Text className="text-sm font-semibold text-red-600">Report a problem with this coach</Text>
                  <Text className="mt-0.5 text-xs text-muted">You can ask to be moved to a different coach.</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      <Modal visible={reportOpen} transparent animationType="slide" onRequestClose={() => setReportOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setReportOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
            <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />
            <Text className="text-2xl font-bold tracking-tight text-text">Report coach</Text>
            <Text className="mt-1 text-sm text-muted">Tell us what went wrong. Only our team sees this — your coach isn't told who reported them.</Text>

            <Text className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">What happened?</Text>
            <View className="flex-row flex-wrap">
              {REPORT_REASONS.map((r) => (
                <GoalChip key={r.value} label={r.label} selected={reason === r.value} onPress={() => setReason(r.value)} />
              ))}
            </View>

            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder="Add any details that will help us (optional)"
              multiline
              numberOfLines={4}
              maxLength={2000}
              textAlignVertical="top"
              className="mt-3 min-h-[96px] rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-text"
            />

            <View className="mt-4 flex-row items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
              <Text className="flex-1 pr-3 text-sm text-slate-700">I'd like to be assigned a different coach</Text>
              <Switch value={wantsNewCoach} onValueChange={setWantsNewCoach} />
            </View>

            <View className="mt-6">
              <PrimaryButton title="Send Report" onPress={submitReport} loading={isSubmittingReport} />
            </View>
            <Pressable onPress={() => setReportOpen(false)} className="mt-3 items-center py-3">
              <Text className="text-sm font-semibold text-muted">Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View, Text, ScrollView, Pressable } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { getUpcoming, type UpcomingCalendarItem } from "@/services/calendar.service";
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  getGoogleCalendarErrorMessage,
  getGoogleCalendarStatus,
  type GoogleCalendarStatus
} from "@/services/googleCalendar.service";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "GoogleCalendarPreview">;

function formatScheduledAt(event: UpcomingCalendarItem) {
  // All-day Google events arrive as a bare "YYYY-MM-DD"; parse as a local date so the
  // day doesn't shift with the timezone, and don't show a meaningless midnight time.
  if (event.type === "GOOGLE_EVENT" && /^\d{4}-\d{2}-\d{2}$/.test(event.scheduledAt)) {
    const [year, month, day] = event.scheduledAt.split("-").map(Number);
    return `${new Date(year, month - 1, day).toDateString()} • All day`;
  }

  return new Date(event.scheduledAt).toLocaleString();
}

export function GoogleCalendarPreview() {
  const [events, setEvents] = useState<UpcomingCalendarItem[]>([]);
  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isGoogleStatusLoading, setIsGoogleStatusLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const navigation = useNavigation<Nav>();

  const loadEvents = useCallback(() => {
    getUpcoming()
      .then(setEvents)
      .catch(() => undefined);
  }, []);

  const loadGoogleStatus = useCallback(async () => {
    try {
      setGoogleStatus(await getGoogleCalendarStatus());
    } catch (error) {
      // Google Calendar is optional — the FitNerve agenda below must keep working.
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't check your Google Calendar connection."));
    } finally {
      setIsGoogleStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    loadGoogleStatus();
  }, [loadEvents, loadGoogleStatus]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setGoogleError(null);
    setGoogleNotice(null);

    try {
      const result = await connectGoogleCalendar();

      if (result.status === "connected") {
        await loadGoogleStatus();
        loadEvents();
      } else if (result.status === "denied") {
        setGoogleNotice("Google Calendar wasn't connected because access wasn't granted.");
      }
      // "cancelled": the user backed out of Google's screen — nothing to report.
    } catch (error) {
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't connect Google Calendar. Please try again."));
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    setGoogleError(null);
    setGoogleNotice(null);

    try {
      await disconnectGoogleCalendar();
      setGoogleStatus({ connected: false });
      loadEvents();
    } catch (error) {
      setGoogleError(getGoogleCalendarErrorMessage(error, "Couldn't disconnect Google Calendar. Please try again."));
    } finally {
      setIsDisconnecting(false);
    }
  };

  const isGoogleConnected = googleStatus?.connected === true;

  return (
    <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-32 pt-5">
      <View className="mb-4 flex-row items-center">
        <Pressable
          onPress={() => navigation.navigate("MainTabs", { screen: "Appointments" })}
          className="h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white shadow-soft shadow-slate-900/5"
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color="#0F172A" />
        </Pressable>
        <View className="ml-4">
          <Text className="text-3xl font-bold tracking-tight text-text">Upcoming Schedule</Text>
          <Text className="text-sm leading-6 text-muted">Your upcoming appointments at a glance.</Text>
        </View>
      </View>

      <View className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
        <View className="flex-row items-center">
          <MaterialCommunityIcons name="calendar-sync-outline" size={20} color="#2563EB" />
          <Text className="ml-2 flex-1 text-lg font-bold text-text">Google Calendar</Text>
          {isGoogleStatusLoading ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : isGoogleConnected ? (
            <Text className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Connected</Text>
          ) : null}
        </View>

        <Text className="mt-2 text-sm leading-5 text-muted">
          {isGoogleConnected
            ? `Google Calendar connected${
                googleStatus?.connectedAt ? ` on ${new Date(googleStatus.connectedAt).toLocaleDateString()}` : ""
              }. Your Google events show up in the agenda below.`
            : "See your Google Calendar events alongside your FitNerve schedule."}
        </Text>

        {googleError ? <Text className="mt-2 text-sm text-red-600">{googleError}</Text> : null}
        {googleNotice ? <Text className="mt-2 text-sm text-slate-600">{googleNotice}</Text> : null}

        {isGoogleStatusLoading ? null : isGoogleConnected ? (
          <Pressable
            onPress={handleDisconnect}
            disabled={isDisconnecting}
            className="mt-4 items-center rounded-lg bg-red-50 px-3 py-3"
            style={{ opacity: isDisconnecting ? 0.7 : 1 }}
          >
            <Text className="text-sm font-semibold text-red-600">
              {isDisconnecting ? "Disconnecting Google Calendar..." : "Disconnect Google Calendar"}
            </Text>
          </Pressable>
        ) : (
          <View className="mt-4">
            <PrimaryButton
              title={isConnecting ? "Connecting Google Calendar..." : "Connect Google Calendar"}
              onPress={handleConnect}
              disabled={isConnecting}
            />
          </View>
        )}
      </View>

      <SectionHeader title="Agenda" />

      {events.length === 0 ? (
        <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-600">No upcoming events yet.</Text>
        </View>
      ) : (
        events.map((e) => (
          <View key={e.id} className="mb-4 rounded-[20px] bg-white p-4 shadow-soft">
            <View className="mb-1 flex-row items-center">
              <MaterialCommunityIcons
                name={e.type === "GOOGLE_EVENT" ? "calendar-sync-outline" : e.type === "WORKOUT" ? "dumbbell" : "calendar-account"}
                size={16}
                color={e.type === "GOOGLE_EVENT" ? "#059669" : e.type === "WORKOUT" ? "#8B5CF6" : "#2563EB"}
              />
              <Text className="ml-2 flex-1 font-bold text-text">{e.title}</Text>
              {e.type === "GOOGLE_EVENT" ? (
                <Text className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Google Calendar
                </Text>
              ) : null}
            </View>
            <Text className="text-sm text-slate-600">{formatScheduledAt(e)}</Text>
            {e.durationMinutes != null ? <Text className="text-sm text-slate-500">Duration: {e.durationMinutes} mins</Text> : null}
            {e.coach ? <Text className="text-sm text-slate-500">Coach: {e.coach}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}


import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Switch, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getNotifications,
  getUnreadNotificationCount,
  getNotificationPreferences,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
  type Notification,
  type NotificationPreferences,
  type NotificationType
} from "@/services/notification.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { getAuthErrorMessage } from "@/services/auth.service";
import { notify } from "@/utils/alerts";
import { useAppStore } from "@/store/appStore";

const TYPE_ICON: Record<NotificationType, { icon: keyof typeof MaterialCommunityIcons.glyphMap; bg: string; color: string }> = {
  WORKOUT_REMINDER: { icon: "run-fast", bg: "bg-orange-50", color: "#F97316" },
  WORKOUT_ASSIGNED: { icon: "dumbbell", bg: "bg-violet-50", color: "#7C3AED" },
  APPOINTMENT_REMINDER: { icon: "calendar-clock", bg: "bg-sky-50", color: "#0EA5E9" },
  APPOINTMENT_CHANGED: { icon: "calendar-edit", bg: "bg-amber-50", color: "#D97706" },
  COACH_MESSAGE: { icon: "chat-processing-outline", bg: "bg-emerald-50", color: "#22C55E" },
  ANNOUNCEMENT: { icon: "bullhorn-outline", bg: "bg-amber-50", color: "#D97706" },
  SYSTEM: { icon: "cog-outline", bg: "bg-slate-100", color: "#64748B" }
};

const PREFERENCE_ICON: Record<string, { icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string }> = {
  workoutReminders: { icon: "run-fast", color: "#F97316" },
  appointmentReminders: { icon: "calendar-clock", color: "#0EA5E9" },
  coachMessages: { icon: "chat-processing-outline", color: "#22C55E" },
  announcements: { icon: "bullhorn-outline", color: "#D97706" }
};

export function NotificationsScreen() {
  const setAppUnreadCount = useAppStore((state) => state.setUnreadNotificationCount);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>();
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [actionError, setActionError] = useState<string>();

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(undefined);
    const [notificationsResult, unreadResult, preferencesResult] = await Promise.allSettled([
      getNotifications(),
      getUnreadNotificationCount(),
      getNotificationPreferences()
    ]);
    if (notificationsResult.status === "fulfilled") setNotifications(notificationsResult.value.items);
    else setLoadError(getAuthErrorMessage(notificationsResult.reason, "Unable to load notifications."));
    if (unreadResult.status === "fulfilled") {
      const unread = unreadResult.value;
      setUnreadCount(unread);
      setAppUnreadCount(unread);
      if (unread > 0) {
        try {
          await markAllNotificationsRead();
          setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
          setUnreadCount(0);
          setAppUnreadCount(0);
        } catch (error) {
          setActionError(getAuthErrorMessage(error, "Couldn't mark notifications as read."));
        }
      }
    }
    if (preferencesResult.status === "fulfilled") setPreferences(preferencesResult.value);
    setIsLoading(false);
  }, [setAppUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleMarkRead = async (id: string) => {
    const previous = notifications;
    setActionError(undefined);
    setNotifications((current) => current.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((count) => count == null ? count : Math.max(0, count - 1));
    setAppUnreadCount(Math.max(0, useAppStore.getState().unreadNotificationCount - 1));
    try {
      await markNotificationRead(id);
    } catch (error) {
      setNotifications(previous);
      setUnreadCount((count) => count == null ? count : count + 1);
      setAppUnreadCount(useAppStore.getState().unreadNotificationCount + 1);
      setActionError(getAuthErrorMessage(error, "We couldn't update this notification. Please try again."));
    }
  };

  const handleMarkAllRead = async () => {
    if (isMarkingAllRead || unreadCount === 0) return;
    setIsMarkingAllRead(true);
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setAppUnreadCount(0);
      notify("Notifications updated", "All notifications are now marked as read.");
    } catch (error) {
      notify("Couldn't mark notifications as read", getAuthErrorMessage(error, "Please try again."));
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  const togglePreference = async (key: keyof Omit<NotificationPreferences, "id" | "userId" | "updatedAt">) => {
    if (!preferences) return;
    const previous = preferences;
    const next = { ...preferences, [key]: !preferences[key] };
    setActionError(undefined);
    setPreferences(next);
    try {
      setPreferences(await updateNotificationPreferences({ [key]: next[key] }));
    } catch (error) {
      setPreferences(previous);
      setActionError(getAuthErrorMessage(error, "We couldn't save your notification preference. Please try again."));
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    try { await load(); } finally { setRefreshing(false); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <FlatList
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
        contentContainerClassName="px-5 pb-10 pt-2"
        data={notifications}
        keyExtractor={(item) => item.id}
        windowSize={7}
        maxToRenderPerBatch={10}
        initialNumToRender={10}
        removeClippedSubviews
        ListHeaderComponent={
          <>
            <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Notifications</Text>
            <Text className="mb-6 text-sm leading-6 text-muted">Reminders, coach messages, and announcements.</Text>
            {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
            {loadError ? <Text className="mb-3 text-sm text-red-600">{loadError}</Text> : null}
            {actionError ? <Text accessibilityRole="alert" className="mb-3 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{actionError}</Text> : null}
            {loadError ? <Pressable accessibilityRole="button" onPress={refresh} className="mb-3 self-start rounded-xl bg-blue-50 px-4 py-2"><Text className="font-semibold text-blue-700">Try again</Text></Pressable> : null}
            {notifications.length > 0 ? (
              <View className="mb-2">
                {unreadCount != null && unreadCount > 0 ? <Text className="mb-2 text-center text-xs text-muted">{unreadCount} unread notification{unreadCount === 1 ? "" : "s"}</Text> : null}
                {unreadCount === 0 ? (
                  <View className="rounded-2xl bg-emerald-50 px-4 py-3">
                    <Text className="text-center text-sm font-medium text-emerald-700">All caught up</Text>
                  </View>
                ) : (
                  <PrimaryButton
                    title={isMarkingAllRead ? "Marking as read…" : "Mark all as read"}
                    onPress={handleMarkAllRead}
                    loading={isMarkingAllRead}
                    disabled={isLoading}
                  />
                )}
              </View>
            ) : null}
          </>
        }
        renderItem={({ item }) => {
          const config = TYPE_ICON[item.type] ?? TYPE_ICON.SYSTEM;
          return (
            <Pressable
              onPress={() => !item.isRead && handleMarkRead(item.id)}
              className={`mb-3 flex-row items-start rounded-[24px] p-4 shadow-soft shadow-slate-900/5 ${item.isRead ? "bg-white" : "bg-sky-50"}`}
            >
              <View className={`mr-3 h-10 w-10 items-center justify-center rounded-[14px] ${config.bg}`}>
                <MaterialCommunityIcons name={config.icon} size={18} color={config.color} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-slate-900">{item.title}</Text>
                <Text className="mt-1 text-sm text-slate-600">{item.body}</Text>
                <Text className="mt-2 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          !isLoading && !loadError ? <Text className="mb-4 text-sm text-muted">You're all caught up.</Text> : null
        }
        ListFooterComponent={
          preferences ? (
            <>
              <SectionHeader title="Preferences" />
              {(
                [
                  ["workoutReminders", "Workout Reminders"],
                  ["appointmentReminders", "Appointment Reminders"],
                  ["coachMessages", "Coach Messages"],
                  ["announcements", "Announcements"]
                ] as const
              ).map(([key, label]) => {
                const config = PREFERENCE_ICON[key];
                return (
                  <View key={key} className="mb-3 flex-row items-center justify-between rounded-[20px] bg-white p-4 shadow-soft shadow-slate-900/5">
                    <View className="flex-row items-center">
                      <View className="mr-3 h-9 w-9 items-center justify-center rounded-[12px] bg-slate-50">
                        <MaterialCommunityIcons name={config.icon} size={16} color={config.color} />
                      </View>
                      <Text className="text-sm text-slate-800">{label}</Text>
                    </View>
                    <Switch accessibilityLabel={label} value={preferences[key]} onValueChange={() => togglePreference(key)} />
                  </View>
                );
              })}
            </>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

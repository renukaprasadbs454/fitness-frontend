import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { getActivityFeed, type ActivityFeedItem } from "@/services/activity.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

const TYPE_ICON: Record<string, { icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string }> = {
  WORKOUT_COMPLETED: { icon: "dumbbell", color: "#8B5CF6" },
  MEAL_LOGGED: { icon: "food-apple", color: "#22C55E" },
  HYDRATION_GOAL: { icon: "cup-water", color: "#06B6D4" },
  APPOINTMENT_BOOKED: { icon: "calendar-account", color: "#2563EB" },
  STEP_MILESTONE: { icon: "shoe-print", color: "#F97316" },
  BMI_LOGGED: { icon: "scale-bathroom", color: "#EF4444" },
  WEIGHT_LOGGED: { icon: "weight-kilogram", color: "#EF4444" },
  OTHER: { icon: "star-outline", color: "#64748B" }
};

const PAGE_SIZE = 20;

export function ActivityFeedScreen() {
  const [items, setItems] = useState<ActivityFeedItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);

      getActivityFeed({ page: 1, limit: PAGE_SIZE })
        .then(({ items: fetched, meta }) => {
          if (cancelled) return;
          setItems(fetched);
          setPage(1);
          setTotalPages(meta?.totalPages ?? 1);
        })
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  const loadMore = async () => {
    if (isLoadingMore || page >= totalPages) return;
    setIsLoadingMore(true);
    try {
      const nextPage = page + 1;
      const { items: fetched, meta } = await getActivityFeed({ page: nextPage, limit: PAGE_SIZE });
      setItems((current) => [...current, ...fetched]);
      setPage(nextPage);
      setTotalPages(meta?.totalPages ?? nextPage);
    } catch {
      // silently keep current list — user can retry via the button again
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Activity Feed</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Every win and update, in order.</Text>

        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

        {!isLoading && items.length === 0 ? (
          <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-600">No activity yet.</Text>
          </View>
        ) : (
          items.map((item) => {
            const config = TYPE_ICON[item.type] ?? TYPE_ICON.OTHER;
            return (
              <View key={item.id} className="mb-3 flex-row items-start rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5">
                <View className="mr-3 h-10 w-10 items-center justify-center rounded-[14px]" style={{ backgroundColor: `${config.color}15` }}>
                  <MaterialCommunityIcons name={config.icon} size={18} color={config.color} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm leading-6 text-slate-700">{item.description}</Text>
                  <Text className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}</Text>
                </View>
              </View>
            );
          })
        )}

        {!isLoading && page < totalPages ? (
          <Pressable
            onPress={loadMore}
            disabled={isLoadingMore}
            className="mt-2 items-center rounded-[24px] border border-border bg-white py-4"
          >
            {isLoadingMore ? <ActivityIndicator color="#2563EB" /> : <Text className="text-sm font-semibold text-primary">Load More</Text>}
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { RootStackParamList } from "@/types/navigation";
import { getCoaches, type Coach } from "@/services/coach.service";
import { getFavoriteCoachIds, setCoachFavorite } from "@/services/engagement.service";
import { getAppointments } from "@/services/appointment.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { notify } from "@/utils/alerts";

type Nav = NativeStackNavigationProp<RootStackParamList, "Coaches">;

export function CoachesScreen() {
  const navigation = useNavigation<Nav>();
  const assignedCoachId = useAppStore((state) => (state.authUser?.assignedCoachId as string | undefined) ?? undefined);
  const refreshProfile = useAppStore((state) => state.refreshProfile);
  // Coaches this user is working with: assigned by an admin, or booked/completed a session with (not cancelled).
  const [bookedCoachIds, setBookedCoachIds] = useState<string[]>([]);
  const [view, setView] = useState<"MINE" | "ALL" | "FAV">("MINE");
  const [hasPickedView, setHasPickedView] = useState(false);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      getCoaches({ limit: 100 })
        .then(({ items }) => setCoaches(items))
        .catch((err) => setError(getAuthErrorMessage(err, "Unable to load coaches.")))
        .finally(() => setIsLoading(false));
      getFavoriteCoachIds().then(setFavoriteIds).catch(() => undefined);
      // The assigned coach can change (an admin swap or a report), so re-read the profile too.
      refreshProfile();
      getAppointments({ limit: 100 })
        .then(({ items }) =>
          setBookedCoachIds([...new Set(items.filter((a) => a.status !== "CANCELLED").map((a) => a.coachId))])
        )
        .catch(() => undefined);
    }, [refreshProfile])
  );

  const refreshCoaches = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [{ items }, favorites, appointments] = await Promise.all([
        getCoaches({ limit: 100 }), getFavoriteCoachIds().catch(() => [] as string[]), getAppointments({ limit: 100 }).catch(() => ({ items: [] }))
      ]);
      setCoaches(items);
      setFavoriteIds(favorites);
      setBookedCoachIds([...new Set(appointments.items.filter((item) => item.status !== "CANCELLED").map((item) => item.coachId))]);
      await refreshProfile();
    } finally { setIsRefreshing(false); }
  }, [refreshProfile]);

  const myCoachIds = useMemo(
    () => new Set([...bookedCoachIds, ...(assignedCoachId ? [assignedCoachId] : [])]),
    [bookedCoachIds, assignedCoachId]
  );

  // Until the user picks a tab, land on "My coaches" when they have any, otherwise on everyone.
  const activeView = hasPickedView ? view : myCoachIds.size > 0 ? "MINE" : "ALL";
  const selectView = (next: "MINE" | "ALL" | "FAV") => {
    setView(next);
    setHasPickedView(true);
  };

  const toggleFavorite = async (coachId: string) => {
    const nextFavorite = !favoriteIds.includes(coachId);
    // Optimistic: the star flips immediately; the server's list wins when it answers.
    setFavoriteIds((ids) => (nextFavorite ? [...ids, coachId] : ids.filter((id) => id !== coachId)));
    try {
      setFavoriteIds(await setCoachFavorite(coachId, nextFavorite));
    } catch (err) {
      setFavoriteIds((ids) => (nextFavorite ? ids.filter((id) => id !== coachId) : [...ids, coachId]));
      notify("Couldn't update favourites", getAuthErrorMessage(err, "Please try again."));
    }
  };

  // Your coach first, then favourites, then everyone else (original order kept within each group).
  const visibleCoaches = useMemo(() => {
    const rank = (c: Coach) => (c.id === assignedCoachId ? 0 : favoriteIds.includes(c.id) ? 1 : 2);
    return coaches
      .filter((c) => (activeView === "MINE" ? myCoachIds.has(c.id) : activeView === "FAV" ? favoriteIds.includes(c.id) : true))
      .map((c, index) => ({ c, index }))
      .sort((a, b) => rank(a.c) - rank(b.c) || a.index - b.index)
      .map(({ c }) => c);
  }, [coaches, favoriteIds, activeView, myCoachIds, assignedCoachId]);

  return (
    <View className="flex-1 bg-background">
      <BackButton />
      <ScrollView refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshCoaches} />} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Coaches</Text>
        <Text className="mb-4 text-sm leading-6 text-muted">Your coaches are the ones you have booked or been assigned. Browse everyone under "All coaches", and tap the star to keep a coach in your favourites.</Text>
        <View className="mb-4 flex-row flex-wrap">
          <GoalChip label={`My coaches (${myCoachIds.size})`} selected={activeView === "MINE"} onPress={() => selectView("MINE")} />
          <GoalChip label="All coaches" selected={activeView === "ALL"} onPress={() => selectView("ALL")} />
          <GoalChip label={`★ Favourites (${favoriteIds.length})`} selected={activeView === "FAV"} onPress={() => selectView("FAV")} />
        </View>
        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
        {error ? <Text className="mb-4 text-sm text-orange-500">{error}</Text> : null}

        {visibleCoaches.map((coach) => {
          const isFavorite = favoriteIds.includes(coach.id);
          return (
            // Rows glide to their new position when a star re-orders the list, and fade when filtered.
            <Animated.View
              key={coach.id}
              layout={LinearTransition.duration(350)}
              entering={FadeIn.duration(250)}
              exiting={FadeOut.duration(180)}
            >
              <Pressable
                onPress={() => navigation.navigate("CoachDetail", { coachId: coach.id })}
                className={`mb-4 rounded-[28px] border bg-white p-5 shadow-soft shadow-slate-900/5 ${isFavorite ? "border-amber-200" : "border-white/80"}`}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <View className="flex-row flex-wrap items-center">
                      <Text className="mr-2 text-lg font-bold text-text">{coach.user.fullName}</Text>
                      {coach.id === assignedCoachId ? (
                        <View className="rounded-full bg-emerald-50 px-2.5 py-0.5">
                          <Text className="text-xs font-semibold text-emerald-700">Your coach</Text>
                        </View>
                      ) : null}
                    </View>
                    {coach.specialties.length > 0 ? (
                      <Text className="mt-1 text-sm text-muted" numberOfLines={1}>{coach.specialties.join(" · ")}</Text>
                    ) : null}
                    {coach.experienceYears ? (
                      <Text className="mt-1 text-xs text-slate-500">{coach.experienceYears} years experience</Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => toggleFavorite(coach.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={isFavorite ? `Remove ${coach.user.fullName} from favourites` : `Add ${coach.user.fullName} to favourites`}
                    className="mr-1 h-10 w-10 items-center justify-center rounded-full bg-slate-50"
                  >
                    <MaterialCommunityIcons name={isFavorite ? "star" : "star-outline"} size={22} color={isFavorite ? "#F59E0B" : "#94A3B8"} />
                  </Pressable>
                  <MaterialCommunityIcons name="chevron-right" size={24} color="#94A3B8" />
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        {!isLoading && visibleCoaches.length === 0 ? (
          <Text className="text-sm text-muted">
            {activeView === "MINE"
              ? "You don't have a coach yet. Open \"All coaches\" to find one and book a session."
              : activeView === "FAV"
                ? "No favourites yet. Tap the star on a coach to add them here."
                : "No coaches are available right now."}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

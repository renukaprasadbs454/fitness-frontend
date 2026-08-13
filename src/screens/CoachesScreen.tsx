import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import { getCoaches, type Coach } from "@/services/coach.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "Coaches">;

export function CoachesScreen() {
  const navigation = useNavigation<Nav>();
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      getCoaches()
        .then(({ items }) => setCoaches(items))
        .catch((err) => setError(getAuthErrorMessage(err, "Unable to load coaches.")))
        .finally(() => setIsLoading(false));
    }, [])
  );

  return (
    <View className="flex-1 bg-background">
      <BackButton />
      <FlatList
        className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`}
        contentContainerClassName="px-5 pb-10 pt-2"
        data={coaches}
        keyExtractor={(item) => item.id}
        windowSize={7}
        maxToRenderPerBatch={8}
        initialNumToRender={8}
        removeClippedSubviews
        ListHeaderComponent={
          <>
            <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Coaches</Text>
            <Text className="mb-6 text-sm leading-6 text-muted">Find a coach and book your next session.</Text>
            {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
            {error ? <Text className="mb-4 text-sm text-orange-500">{error}</Text> : null}
          </>
        }
        renderItem={({ item: coach }) => (
          <Pressable
            onPress={() => navigation.navigate("CoachDetail", { coachId: coach.id })}
            className="mb-4 rounded-[28px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-lg font-bold text-text">{coach.user.fullName}</Text>
                {coach.specialties.length > 0 ? (
                  <Text className="mt-1 text-sm text-muted" numberOfLines={1}>{coach.specialties.join(" · ")}</Text>
                ) : null}
                {coach.experienceYears ? (
                  <Text className="mt-1 text-xs text-slate-500">{coach.experienceYears} years experience</Text>
                ) : null}
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color="#94A3B8" />
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? <Text className="text-sm text-muted">No coaches are available right now.</Text> : null
        }
      />
    </View>
  );
}

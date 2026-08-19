import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import { getProgressPhotoSessions, type ProgressPhotoSession } from "@/services/progress.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "TransformationHistory">;

export function TransformationHistoryScreen() {
  const navigation = useNavigation<Nav>();
  const [sessions, setSessions] = useState<ProgressPhotoSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      getProgressPhotoSessions()
        .then(setSessions)
        .catch((err) => setError(getAuthErrorMessage(err, "Unable to load your photo history.")))
        .finally(() => setIsLoading(false));
    }, [])
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Photo History</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Every transformation photo set you've saved, newest first.</Text>

        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}
        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}

        {!isLoading && sessions.length === 0 ? (
          <Text className="text-sm text-muted">No saved photo sets yet.</Text>
        ) : (
          sessions.map((session) => {
            // A re-uploaded angle is a duplicate row (uploads are insert-only), so
            // de-dupe to one thumbnail per angle for the preview strip and count.
            const latestPerAngle = [...session.photos]
              .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
              .reduce<Record<string, (typeof session.photos)[number]>>((acc, photo) => {
                acc[photo.angle] = photo;
                return acc;
              }, {});
            const uniquePhotos = Object.values(latestPerAngle);

            return (
              <Pressable
                key={session.sessionId}
                onPress={() => navigation.navigate("TransformationSessionDetail", { session })}
                className="mb-3 flex-row items-center rounded-[26px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5"
              >
                <View className="mr-4 flex-row">
                  {uniquePhotos.map((photo, index) => (
                    <Image
                      key={photo.id}
                      source={{ uri: photo.url }}
                      className="h-14 w-14 rounded-2xl border-2 border-white"
                      style={{ marginLeft: index === 0 ? 0 : -16 }}
                      contentFit="cover"
                    />
                  ))}
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-text">
                    {new Date(session.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                  </Text>
                  <Text className="mt-1 text-sm text-muted">{uniquePhotos.length} of 4 angles saved</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

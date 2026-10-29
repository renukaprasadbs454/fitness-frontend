import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import { getProgressPhotoSessions, type ProgressPhotoSession } from "@/services/progress.service";
import { deleteMedia } from "@/services/media.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { confirmAction, notify } from "@/utils/alerts";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "TransformationHistory">;

export function TransformationHistoryScreen() {
  const navigation = useNavigation<Nav>();
  const [sessions, setSessions] = useState<ProgressPhotoSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [deletingSessionId, setDeletingSessionId] = useState<string>();

  const loadSessions = useCallback(() => {
    return getProgressPhotoSessions()
      .then(setSessions)
      .catch((err) => setError(getAuthErrorMessage(err, "Unable to load your photo history.")))
      .finally(() => setIsLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSessions();
    }, [loadSessions])
  );

  const deleteSessions = async (targets: ProgressPhotoSession[]) => {
    const photoIds = targets.flatMap((session) => session.photos.map((photo) => photo.id));
    await Promise.all(photoIds.map((id) => deleteMedia(id)));
    await loadSessions();
  };

  const handleDeleteAll = () => {
    confirmAction(
      "Delete all photo sets?",
      "This permanently removes every transformation photo you've saved. This can't be undone.",
      async () => {
        try {
          await deleteSessions(sessions);
        } catch (err) {
          notify("Unable to delete", getAuthErrorMessage(err, "Something went wrong. Try again."));
        }
      },
      "Delete All"
    );
  };

  const handleDeleteSession = (session: ProgressPhotoSession) => {
    confirmAction(
      "Delete this photo set?",
      "This permanently removes this transformation photo set. This can't be undone.",
      async () => {
        setDeletingSessionId(session.sessionId);
        try {
          await deleteSessions([session]);
        } catch (err) {
          notify("Unable to delete", getAuthErrorMessage(err, "Something went wrong. Try again."));
        } finally {
          setDeletingSessionId(undefined);
        }
      },
      "Delete"
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <View className="mb-1 flex-row items-start justify-between">
          <Text className="text-3xl font-bold tracking-tight text-text">Photo History</Text>
          {sessions.length > 0 ? (
            <Pressable onPress={handleDeleteAll} className="mt-2 flex-row items-center rounded-full bg-red-50 px-3 py-2">
              <MaterialCommunityIcons name="trash-can-outline" size={14} color="#DC2626" />
              <Text className="ml-1 text-xs font-semibold text-red-600">Delete All</Text>
            </Pressable>
          ) : null}
        </View>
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

            const isDeleting = deletingSessionId === session.sessionId;

            return (
              <View
                key={session.sessionId}
                className="mb-3 flex-row items-center rounded-[26px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5"
              >
                <Pressable
                  onPress={() => navigation.navigate("TransformationSessionDetail", { session })}
                  className="flex-1 flex-row items-center"
                >
                  <View className="mr-4 flex-row">
                    {uniquePhotos.map((photo, index) => (
                      <Image
                        key={photo.id}
                        source={{ uri: photo.url }}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          borderWidth: 2,
                          borderColor: "#FFFFFF",
                          marginLeft: index === 0 ? 0 : -16
                        }}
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
                <Pressable
                  onPress={() => handleDeleteSession(session)}
                  disabled={isDeleting}
                  hitSlop={8}
                  className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-red-50"
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color="#DC2626" />
                  ) : (
                    <MaterialCommunityIcons name="trash-can-outline" size={16} color="#DC2626" />
                  )}
                </Pressable>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

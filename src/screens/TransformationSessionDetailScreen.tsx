import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useRoute } from "@react-navigation/native";
import { RemoteImage } from "@/components/RemoteImage";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import type { PhotoAngle } from "@/services/progress.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Route = RouteProp<RootStackParamList, "TransformationSessionDetail">;

const ANGLE_LABELS: Record<PhotoAngle, string> = { FRONT: "Front", LEFT: "Left Side", RIGHT: "Right Side", BACK: "Back" };
const ANGLE_ORDER: PhotoAngle[] = ["FRONT", "LEFT", "RIGHT", "BACK"];

export function TransformationSessionDetailScreen() {
  const [previewUri, setPreviewUri] = useState<string>();
  const route = useRoute<Route>();
  const { session } = route.params;

  // Sorted oldest-first so a re-uploaded angle (a duplicate row, since uploads are
  // insert-only) overwrites with the newest photo, not the first one found.
  const photosByAngle = new Map(
    [...session.photos]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((p) => [p.angle, p])
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">
          {new Date(session.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
        </Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Saved transformation photo set.</Text>

        <View className="flex-row flex-wrap justify-between">
          {ANGLE_ORDER.map((angle) => {
            const photo = photosByAngle.get(angle);
            return (
              <View key={angle} className="mb-4 w-[48%] tablet:w-[23%] rounded-[28px] bg-white p-4 shadow-soft shadow-slate-900/5">
                <Text className="mb-3 text-sm font-semibold text-slate-900">{ANGLE_LABELS[angle]}</Text>
                <View className="h-48 items-center justify-center overflow-hidden rounded-[24px] border border-dashed border-slate-300 bg-slate-50">
                  {photo ? (
                    <RemoteImage uri={photo.url} onPress={() => setPreviewUri(photo.url)} style={{ width: "100%", height: "100%" }} />
                  ) : (
                    <Text className="text-sm text-muted">Not captured</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <ImagePreviewModal uri={previewUri} visible={Boolean(previewUri)} onClose={() => setPreviewUri(undefined)} />
    </SafeAreaView>
  );
}

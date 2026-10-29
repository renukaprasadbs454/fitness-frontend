import { Image, Pressable, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { LinearGradient } from "expo-linear-gradient";
import { getWorkoutImage } from "@/utils/workoutImages";
import { resolveMediaUrl } from "@/services/apiClient";
import { RemoteImage } from "@/components/RemoteImage";

type Props = {
  title: string;
  description: string;
  duration: string;
  difficulty: string;
  accent: string;
  category?: string;
  imageUrl?: string | null;
  tag?: string;
  note?: string | null;
  onPress?: () => void;
};

export function WorkoutCard({ title, description, duration, difficulty, accent, category, imageUrl, tag, note, onPress }: Props) {
  const localImageConfig = getWorkoutImage(category || title);
  // Uploaded covers can come back as relative "/uploads/..." paths (local storage); make them absolute.
  const coverUrl = resolveMediaUrl(imageUrl);

  return (
    <Pressable onPress={onPress} className="mb-5 overflow-hidden rounded-[32px] border border-slate-100 bg-white shadow-card shadow-slate-900/10">
      {/* Hero — Zoomed out image container so 100% of the image is seen with margin */}
      {coverUrl && (coverUrl.startsWith("http") || coverUrl.startsWith("file")) ? (
        <View className="relative h-56 w-full items-center justify-center p-6 bg-slate-50">
          <RemoteImage uri={coverUrl} contentFit="contain" className="bg-transparent" style={{ width: "90%", height: "90%" }} />
          <View className="absolute left-4 top-4 rounded-full bg-white/90 px-3.5 py-1.5 shadow-sm border border-slate-100">
            <Text className="text-xs font-bold uppercase tracking-[1.2px]" style={{ color: accent }}>
              {difficulty}
            </Text>
          </View>
        </View>
      ) : localImageConfig ? (
        <View className="relative h-56 w-full items-center justify-center p-6" style={{ backgroundColor: localImageConfig.lightBg }}>
          <Image
            source={localImageConfig.image}
            style={{ width: "85%", height: "85%" }}
            resizeMode="contain"
          />
          {/* Difficulty badge overlay */}
          <View className="absolute left-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 shadow-sm border border-slate-200/60">
            <Text className="text-xs font-bold uppercase tracking-[1.2px]" style={{ color: accent }}>
              {difficulty}
            </Text>
          </View>
        </View>
      ) : (
        <LinearGradient colors={[`${accent}15`, "#ffffff"]} className="h-44 justify-between px-5 py-5">
          <View className="w-14 rounded-full bg-white px-0 py-3 items-center shadow-sm">
            <MaterialCommunityIcons name="dumbbell" size={22} color={accent} />
          </View>
          <View className="self-start rounded-full bg-white/90 px-4 py-2 shadow-sm">
            <Text className="text-xs font-bold uppercase tracking-[1.2px]" style={{ color: accent }}>
              {difficulty}
            </Text>
          </View>
        </LinearGradient>
      )}

      <View className="p-5">
        {tag ? (
          <View className="mb-2 flex-row items-center self-start rounded-full bg-blue-50 px-3 py-1">
            <MaterialCommunityIcons name="account-heart" size={12} color="#2563EB" />
            <Text className="ml-1 text-xs font-semibold text-primary">{tag}</Text>
          </View>
        ) : null}
        {note ? (
          <View className="mb-3 rounded-2xl bg-primary/5 px-3.5 py-2.5">
            <Text className="text-sm leading-5 text-text">{note}</Text>
          </View>
        ) : null}
        <Text className="text-2xl font-bold tracking-tight text-text">{title}</Text>
        <Text className="mt-2 text-sm leading-6 text-muted">{description}</Text>
        <View className="mt-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="rounded-full bg-slate-100 px-4 py-2">
              <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-slate-700">{duration}</Text>
            </View>
          </View>
          <Text className="text-sm font-bold" style={{ color: accent }}>Open Program →</Text>
        </View>
      </View>
    </Pressable>
  );
}

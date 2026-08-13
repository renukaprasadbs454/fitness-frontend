import { useVideoPlayer, VideoView } from "expo-video";
import { View, Text } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

type Props = {
  videoUrl: string;
  accent?: string;
};

export function WorkoutVideoPlayer({ videoUrl, accent = "#2563EB" }: Props) {
  const player = useVideoPlayer(videoUrl, (p) => {
    p.loop = false;
  });

  return (
    <View className="mb-6 overflow-hidden rounded-[28px] bg-slate-900 shadow-card shadow-slate-900/20">
      <View className="flex-row items-center px-5 py-3">
        <MaterialCommunityIcons name="play-circle" size={18} color={accent} />
        <Text className="ml-2 text-xs font-bold uppercase tracking-[1.2px]" style={{ color: accent }}>
          Demo Video
        </Text>
      </View>

      <View className="aspect-video w-full">
        <VideoView
          style={{ width: "100%", height: 220 }}
          player={player}
          allowsFullscreen
          allowsPictureInPicture
        />
      </View>
    </View>
  );
}

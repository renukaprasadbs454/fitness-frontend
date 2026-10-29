import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import MaterialCommunityIcons from "@/components/Icon";
import { PoseGuide } from "@/components/PoseGuide";

type Props = {
  title: string;
  angle: "front" | "back" | "left" | "right";
  imageUri?: string;
  isUploading?: boolean;
  onPress: () => void;
};

export function TransformationPhotoCard({ title, angle, imageUri, isUploading, onPress }: Props) {
  return (
    <View className="mb-4 w-[48%] tablet:w-[23%] rounded-[28px] bg-white p-4 shadow-soft shadow-slate-900/5">
      <Text className="mb-3 text-sm font-semibold text-slate-900">{title}</Text>
      <Pressable
        onPress={onPress}
        disabled={isUploading}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.985 : 1 }]
        })}
        className="h-48 items-center justify-center overflow-hidden rounded-[24px] border border-dashed border-slate-300 bg-slate-50"
      >
        {isUploading ? (
          <ActivityIndicator color="#2563EB" />
        ) : imageUri ? (
          // Explicit style (not className): expo-image only honours className when
          // NativeWind's interop is registered, otherwise it renders 0x0 on Android.
          <Image source={{ uri: imageUri }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={150} />
        ) : (
          <>
            <View className="absolute inset-0">
              <PoseGuide angle={angle} />
            </View>
            <MaterialCommunityIcons name="camera-outline" size={28} color="#64748B" />
            <Text className="mt-3 text-sm font-semibold text-slate-700">Tap to add</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

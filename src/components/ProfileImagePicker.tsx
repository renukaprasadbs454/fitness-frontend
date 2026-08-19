import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

type Props = {
  uri?: string;
  size?: number;
  onPress?: () => void;
};

export function ProfileImagePicker({ uri, size = 112, onPress }: Props) {
  return (
    <View className="items-center">
      <View
        style={{ height: size, width: size, borderRadius: size / 2 }}
        className="items-center justify-center overflow-hidden bg-slate-100 shadow-soft shadow-slate-900/5"
      >
        {uri ? (
          <Image source={{ uri }} style={{ height: size, width: size }} contentFit="cover" transition={150} />
        ) : (
          <MaterialCommunityIcons name="account" size={size * 0.42} color="#94A3B8" />
        )}
      </View>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.96 : 1 }]
        })}
        className="absolute bottom-0 right-0 h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-primary shadow-soft shadow-slate-900/10"
      >
        <MaterialCommunityIcons name="camera-outline" size={18} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}


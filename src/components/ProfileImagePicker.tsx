import { Pressable, View } from "react-native";
import { RemoteImage } from "@/components/RemoteImage";
import MaterialCommunityIcons from "@/components/Icon";

type Props = {
  uri?: string;
  size?: number;
  onPress?: () => void;
  onRemove?: () => void;
};

export function ProfileImagePicker({ uri, size = 112, onPress, onRemove }: Props) {
  return (
    <View className="items-center">
      <View
        style={{ height: size, width: size, borderRadius: size / 2 }}
        className="items-center justify-center overflow-hidden bg-slate-100 shadow-soft shadow-slate-900/5"
      >
        {uri ? (
          <RemoteImage uri={uri} fallbackIcon="account" style={{ height: size, width: size }} onPress={onPress} accessibilityLabel="View profile photo" />
        ) : (
          <MaterialCommunityIcons name="account" size={size * 0.42} color="#94A3B8" />
        )}
      </View>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.96 : 1 }]
        })}
        className="absolute bottom-0 right-0 h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-primary shadow-soft shadow-slate-900/10"
      >
        <MaterialCommunityIcons name="camera-outline" size={18} color="#FFFFFF" />
      </Pressable>
      {uri && onRemove ? (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel="Remove profile photo"
          style={({ pressed }) => ({
            transform: [{ scale: pressed ? 0.96 : 1 }]
          })}
          className="absolute bottom-0 left-0 h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-rose-500 shadow-soft shadow-slate-900/10"
        >
          <MaterialCommunityIcons name="trash-can-outline" size={18} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
}


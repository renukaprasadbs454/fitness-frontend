import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function BackButton() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  if (!navigation.canGoBack()) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={{ paddingTop: insets.top + 4 }}
      className="bg-background px-5 pb-3"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => navigation.goBack()}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.94 : 1 }],
          opacity: pressed ? 0.82 : 1
        })}
        className="h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white shadow-soft shadow-slate-900/5"
      >
        <MaterialCommunityIcons name="chevron-left" size={26} color="#0F172A" />
      </Pressable>
    </View>
  );
}

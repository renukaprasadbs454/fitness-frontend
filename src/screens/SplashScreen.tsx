import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/types/navigation";
import { gradients } from "@/theme/gradients";
import { useAppStore } from "@/store/appStore";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export function SplashScreen({ navigation }: Props) {
  const hasCompletedOnboarding = useAppStore((state) => state.hasCompletedOnboarding);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);

  useEffect(() => {
    const nextScreen = isAuthenticated ? "MainTabs" : hasCompletedOnboarding ? "Login" : "Onboarding";
    const timer = setTimeout(() => navigation.replace(nextScreen), 1800);
    return () => clearTimeout(timer);
  }, [hasCompletedOnboarding, isAuthenticated, navigation]);

  return (
    <LinearGradient colors={gradients.hero} className="flex-1 items-center justify-center px-8">
      <View className="mb-8 h-24 w-24 items-center justify-center rounded-[32px] bg-white/15">
        <Text className="text-3xl font-bold text-white">FN</Text>
      </View>
      <Text className="text-4xl font-bold text-white">FitNerve</Text>
      <Text className="mt-3 text-base text-sky-100">Transform Your Fitness Journey</Text>
      <ActivityIndicator className="mt-12" color="#FFFFFF" size="large" />
    </LinearGradient>
  );
}

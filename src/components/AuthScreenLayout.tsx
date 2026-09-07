import { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { WEB_CONTAINED_XL } from "@/utils/responsive";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthScreenLayout({ title, subtitle, children, footer }: Props) {
  return (
    <LinearGradient colors={["#F8FAFC", "#E0F2FE", "#FFFFFF"]} className="flex-1">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
          <ScrollView className={`flex-1 ${WEB_CONTAINED_XL}`} contentContainerClassName="px-5 pb-10 pt-5">
            <View className="mb-8 rounded-[34px] bg-white/80 p-5 shadow-card shadow-slate-900/10">
              <View className="mb-4 flex-row items-center">
                <View className="h-[56px] w-[56px] items-center justify-center rounded-[20px] bg-sky-100 p-2.5">
                  <Image source={require("../../assets/images/Fitnerve.png")} resizeMode="contain" style={{ width: 40, height: 40 }} />
                </View>
                <View className="flex-1 items-center justify-center pl-3">
                  <Image source={require("../../assets/images/fitnerve-full.png")} resizeMode="contain" style={{ width: "100%", height: 40 }} />
                </View>
              </View>
              <Text className="text-3xl font-bold tracking-tight text-text">{title}</Text>
              <Text className="mt-3 text-sm leading-6 text-muted">{subtitle}</Text>
            </View>
            <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">{children}</View>
            {footer ? <View className="pt-5">{footer}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}


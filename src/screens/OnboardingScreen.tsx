import { useState } from "react";
import { Dimensions, FlatList, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/types/navigation";
import { PrimaryButton } from "@/components/PrimaryButton";

const { width } = Dimensions.get("window");

const slides = [
  { id: "1", title: "Track Your Fitness", subtitle: "Daily insights, metrics, and momentum in one premium dashboard." },
  { id: "2", title: "Personalized Workouts", subtitle: "Goal-based training plans designed to keep every session intentional." },
  { id: "3", title: "Connect With Expert Coaches", subtitle: "Stay accountable with smart guidance, sessions, and real support." }
];

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

export function OnboardingScreen({ navigation }: Props) {
  const [index, setIndex] = useState(0);

  return (
    <LinearGradient colors={["#F8FAFC", "#E0F2FE", "#FFFFFF"]} className="flex-1">
      <FlatList
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={slides}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: slideIndex }) => (
          <View style={{ width }} className="flex-1 justify-between px-8 pb-14 pt-24">
            <View>
              <View className={`mb-10 h-[320px] rounded-[40px] shadow-card shadow-slate-900/10 ${slideIndex === 0 ? "bg-sky-100" : slideIndex === 1 ? "bg-blue-100" : "bg-cyan-100"}`} />
              <Text className="text-4xl font-bold leading-tight tracking-tight text-slate-900">{item.title}</Text>
              <Text className="mt-4 text-base leading-7 text-muted">{item.subtitle}</Text>
            </View>
            <View>
              <View className="mb-8 flex-row">
                {slides.map((slide, dotIndex) => (
                  <View key={slide.id} className={`mr-2 h-2 rounded-full ${dotIndex === index ? "w-8 bg-primary" : "w-2 bg-slate-300"}`} />
                ))}
              </View>
              <PrimaryButton title="Get Started" onPress={() => navigation.replace("MainTabs")} />
            </View>
          </View>
        )}
      />
    </LinearGradient>
  );
}

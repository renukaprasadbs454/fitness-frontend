import { useEffect, useRef, useState } from "react";
import { Animated, FlatList, NativeScrollEvent, NativeSyntheticEvent, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/types/navigation";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/store/appStore";

const AUTO_SCROLL_INTERVAL = 3500;

const slides = [
  { id: "1", title: "Track Your Fitness", subtitle: "Daily insights, metrics, and momentum in one premium dashboard." },
  { id: "2", title: "Personalized Workouts", subtitle: "Goal-based training plans designed to keep every session intentional." },
  { id: "3", title: "Connect With Expert Coaches", subtitle: "Stay accountable with smart guidance, sessions, and real support." }
];

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

export function OnboardingScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const listRef = useRef<FlatList<(typeof slides)[number]>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      const nextIndex = activeIndex === slides.length - 1 ? 0 : activeIndex + 1;
      listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setActiveIndex(nextIndex);
    }, AUTO_SCROLL_INTERVAL);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [activeIndex]);

  const syncIndex = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(nextIndex);
  };

  return (
    <LinearGradient colors={["#F8FAFC", "#E0F2FE", "#FFFFFF"]} className="flex-1">
      <Animated.FlatList
        ref={listRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        data={slides}
        keyExtractor={(item) => item.id}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index
        })}
        onMomentumScrollEnd={syncIndex}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false
        })}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 justify-between px-8 pb-14 pt-24">
            <View>
              <View
                className={`mb-10 h-[320px] rounded-[40px] shadow-card shadow-slate-900/10 ${
                  item.id === "1" ? "bg-sky-100" : item.id === "2" ? "bg-blue-100" : "bg-cyan-100"
                }`}
              />
              <Text className="text-4xl font-bold leading-tight tracking-tight text-slate-900">{item.title}</Text>
              <Text className="mt-4 text-base leading-7 text-muted">{item.subtitle}</Text>
            </View>
            <View>
              <View className="mb-8 flex-row">
                {slides.map((slide, dotIndex) => (
                  <Animated.View
                    key={slide.id}
                    style={{
                      width: scrollX.interpolate({
                        inputRange: slides.map((_, index) => index * width),
                        outputRange: slides.map((_, index) => (index === dotIndex ? 32 : 8)),
                        extrapolate: "clamp"
                      }),
                      opacity: scrollX.interpolate({
                        inputRange: slides.map((_, index) => index * width),
                        outputRange: slides.map((_, index) => (index === dotIndex ? 1 : 0.45)),
                        extrapolate: "clamp"
                      })
                    }}
                    className={`mr-2 h-2 rounded-full ${dotIndex === activeIndex ? "bg-primary" : "bg-slate-300"}`}
                  />
                ))}
              </View>
              <PrimaryButton
                title="Get Started"
                onPress={() => {
                  completeOnboarding();
                  navigation.replace("Login");
                }}
              />
            </View>
          </View>
        )}
      />
    </LinearGradient>
  );
}


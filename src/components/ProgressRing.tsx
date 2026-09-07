import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

type Props = {
  percentage: number;
  size?: number;
  strokeWidth?: number;
};

export function ProgressRing({ percentage, size = 80, strokeWidth = 8 }: Props) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [animatedPercentage, setAnimatedPercentage] = useState(percentage);
  const clampedPercentage = Math.max(0, Math.min(100, animatedPercentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;

  useEffect(() => {
    const listener = animatedValue.addListener(({ value }) => {
      setAnimatedPercentage(value);
    });

    Animated.timing(animatedValue, {
      toValue: percentage,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();

    return () => animatedValue.removeListener(listener);
  }, [animatedValue, percentage]);

  return (
    <View style={{ height: size, width: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#D1D5DB"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#22C55E"
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text className="text-2xl font-bold text-white">{Math.round(clampedPercentage)}%</Text>
    </View>
  );
}



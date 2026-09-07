import { Text, View } from "react-native";
import Svg, { Path, Polyline } from "react-native-svg";

type Props = {
  title: string;
  points: number[];
  color: string;
};

function buildPath(values: number[], height: number, width: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1 || 1)) * width;
      const y = height - ((value - min) / range) * (height - 12) - 6;
      return `${x},${y}`;
    })
    .join(" ");
}

export function ChartCard({ title, points, color }: Props) {
  const plot = buildPath(points, 120, 280);
  return (
    <View className="mb-4 rounded-[30px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
      <Text className="mb-4 text-lg font-bold text-text">{title}</Text>
      <Svg width="100%" height="120" viewBox="0 0 280 120">
        <Path d="M0 96 H280" stroke="#E2E8F0" strokeWidth="1" />
        <Polyline fill="none" points={plot} stroke={color} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  );
}


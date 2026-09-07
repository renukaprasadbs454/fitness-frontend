import { Text, View } from "react-native";

type Props = {
  value: string;
  category: string;
};

export function Gauge({ value, category }: Props) {
  return (
    <View className="items-center rounded-[30px] border border-white/70 bg-white p-6 shadow-card shadow-slate-900/5">
      <View className="h-44 w-44 items-center justify-center rounded-full border-[16px] border-blue-100 border-t-blue-600 border-r-cyan-400">
        <Text className="text-4xl font-bold text-text">{value}</Text>
      </View>
      <Text className="mt-4 text-lg font-semibold text-orange-500">{category}</Text>
      <Text className="mt-2 text-center text-sm leading-6 text-muted">Balanced training and nutrition could bring you back into the healthy range.</Text>
    </View>
  );
}


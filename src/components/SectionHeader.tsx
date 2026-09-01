import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onPressAction?: () => void;
};

export function SectionHeader({ title, subtitle, actionLabel = "View all", onPressAction }: Props) {
  return (
    <View className="mb-4 mt-2 flex-row items-end justify-between">
      <View>
        <Text className="text-[22px] font-bold tracking-tight text-slate-950">{title}</Text>
        {subtitle ? <Text className="mt-1 text-sm leading-5 text-muted">{subtitle}</Text> : null}
      </View>
      {onPressAction ? (
        <Pressable onPress={onPressAction} hitSlop={8}>
          <Text className="text-sm font-semibold text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

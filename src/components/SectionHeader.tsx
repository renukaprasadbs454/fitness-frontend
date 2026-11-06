import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onPressAction?: () => void;
  actionBelow?: boolean;
};

export function SectionHeader({ title, subtitle, actionLabel = "View all", onPressAction, actionBelow = false }: Props) {
  if (actionBelow && onPressAction) {
    return (
      <View className="mb-4 mt-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-[22px] font-bold tracking-tight text-slate-950">{title}</Text>
          <Pressable onPress={onPressAction} hitSlop={8} className="ml-3 shrink-0 items-center rounded-full bg-primary px-4 py-2.5">
            <Text className="text-xs font-semibold text-white">{actionLabel}</Text>
          </Pressable>
        </View>
        {subtitle ? <Text className="mt-1 text-sm leading-5 text-muted">{subtitle}</Text> : null}
      </View>
    );
  }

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

import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
  /** When provided, a tappable "View all" link is shown; sections without a destination show none. */
  onViewAll?: () => void;
};

export function SectionHeader({ title, subtitle, onViewAll }: Props) {
  return (
    <View className="mb-4 mt-2 flex-row items-end justify-between">
      <View>
        <Text className="text-[22px] font-bold tracking-tight text-slate-950">{title}</Text>
        {subtitle ? <Text className="mt-1 text-sm leading-5 text-muted">{subtitle}</Text> : null}
      </View>
      {onViewAll ? (
        <Pressable onPress={onViewAll} hitSlop={8} accessibilityRole="button" accessibilityLabel={`View all ${title}`}>
          <Text className="text-sm font-semibold text-primary">View all</Text>
        </Pressable>
      ) : null}
    </View>
  );
}


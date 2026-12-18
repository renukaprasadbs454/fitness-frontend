import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { formatDuration, formatPrice, getMembership, getPackages, type MembershipPackage, type MembershipStatus } from "@/services/package.service";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function PackagesScreen() {
  const navigation = useNavigation<Nav>();
  const [packages, setPackages] = useState<MembershipPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [membership, setMembership] = useState<MembershipStatus | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(undefined);

    try {
      const [items, current] = await Promise.all([getPackages(), getMembership().catch(() => null)]);
      setPackages(items);
      setMembership(current);
      // Pre-select the highlighted offer (the one carrying a badge), else the first.
      setSelectedId((id) => items.some((pkg) => pkg.id === id) ? id : (items.find((p) => p.badge) ?? items[0])?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load packages.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const selected = packages.find((p) => p.id === selectedId);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-8 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Choose your plan</Text>
        {membership ? (
          <Text className="mb-5 text-sm leading-6 text-muted">
            {membership.status === "ACTIVE"
              ? `${membership.package.name}${membership.source === "TRIAL" ? " trial" : ""} is active until ${new Date(membership.endsAt).toLocaleDateString()}.`
              : "Your membership has ended. Choose a plan to continue."}
          </Text>
        ) : null}

        {isLoading ? <ActivityIndicator className="mt-10" color="#2563EB" /> : null}

        {error ? (
          <View className="rounded-[24px] border border-dashed border-border bg-white p-5">
            <Text className="text-sm text-slate-600">{error}</Text>
            <Pressable onPress={load} className="mt-3">
              <Text className="text-sm font-semibold text-primary">Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {packages.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} selected={pkg.id === selectedId} onPress={() => setSelectedId(pkg.id)} />
        ))}
      </ScrollView>

      {selected ? (
        <View className={`border-t border-border bg-white px-5 pb-6 pt-4 ${WEB_CONTAINED_2XL}`}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-sm text-muted">{`${selected.name} · ${formatDuration(selected.durationMonths, selected.durationDays)}`}</Text>
            <Text className="text-lg font-bold text-text">{formatPrice(selected.price, selected.currency)}</Text>
          </View>
          <PrimaryButton title="Continue to payment" onPress={() => navigation.navigate("PaymentMethods", { packageId: selected.id })} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

type CardProps = { pkg: MembershipPackage; selected: boolean; onPress: () => void };

function PackageCard({ pkg, selected, onPress }: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`mb-4 rounded-[28px] bg-white p-5 shadow-soft shadow-slate-900/5 ${selected ? "border-2 border-primary" : "border-2 border-transparent"}`}
    >
      {pkg.badge ? (
        <View className="absolute -top-3 right-5 rounded-full bg-primary px-3 py-1">
          <Text className="text-[10px] font-bold uppercase tracking-[1px] text-white">{pkg.badge}</Text>
        </View>
      ) : null}

      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-xl font-bold text-text">{pkg.name}</Text>
          <Text className="mt-1 text-xs text-muted">{`${formatDuration(pkg.durationMonths, pkg.durationDays)}${pkg.tagline ? ` · ${pkg.tagline}` : ""}`}</Text>
        </View>
        <MaterialCommunityIcons
          name={selected ? "check-circle" : "checkbox-blank-circle-outline"}
          size={24}
          color={selected ? "#2563EB" : "#CBD5E1"}
        />
      </View>

      <View className="mt-4 flex-row items-end">
        <Text className="text-3xl font-bold text-text">{formatPrice(pkg.durationDays ? pkg.price : pkg.pricePerMonth, pkg.currency)}</Text>
        {pkg.durationDays ? null : <Text className="mb-1 ml-1 text-sm text-muted">/ month</Text>}
      </View>

      <View className="mt-1 flex-row items-center">
        {pkg.originalPrice > pkg.price ? (
          <Text className="mr-2 text-sm text-slate-400 line-through">{formatPrice(pkg.originalPrice, pkg.currency)}</Text>
        ) : null}
        {pkg.durationDays ? null : <Text className="mr-2 text-sm font-semibold text-slate-700">{`${formatPrice(pkg.price, pkg.currency)} total`}</Text>}
        {pkg.discountPercent > 0 ? (
          <View className="rounded-full bg-emerald-50 px-2 py-0.5">
            <Text className="text-xs font-bold text-emerald-600">{`${pkg.discountPercent}% OFF`}</Text>
          </View>
        ) : null}
      </View>
      {pkg.description ? <Text className="mt-3 text-sm leading-5 text-slate-700">{pkg.description}</Text> : null}

      <View className="mt-4 border-t border-slate-100 pt-3">
        {pkg.features.map((feature) => (
          <View key={feature} className="mb-1.5 flex-row items-center">
            <MaterialCommunityIcons name="check-circle-outline" size={16} color="#22C55E" />
            <Text className="ml-2 flex-1 text-sm text-slate-600">{feature}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

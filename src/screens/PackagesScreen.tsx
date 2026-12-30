import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { planColors } from "@/utils/planColor";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { formatDuration, formatPrice, formatSessions, getMembership, getPackages, type MembershipPackage, type MembershipStatus } from "@/services/package.service";
import { getCommerceCatalog, supportsRazorpay, type CommerceCatalog } from "@/services/commerce.service";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function PackagesScreen() {
  const navigation = useNavigation<Nav>();
  const coachId = useRoute<RouteProp<RootStackParamList, "Packages">>().params?.coachId;
  const [packages, setPackages] = useState<MembershipPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [commerce, setCommerce] = useState<CommerceCatalog>();

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(undefined);

    try {
      const [items, current, options] = await Promise.all([
        getPackages(), getMembership(), getCommerceCatalog()
      ]);
      setPackages(items);
      setMembership(current);
      setCommerce(options);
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

  const sessionsLeft = membership?.status === "ACTIVE" ? membership.sessionsLeft : null;
  const selected = packages.find((p) => p.id === selectedId);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-8 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">{membership?.status === "ACTIVE" ? "Your plan" : "Choose your plan"}</Text>
        {membership ? (
          <Text className="mb-5 text-sm leading-6 text-muted">
            {membership.status === "ACTIVE"
              ? `${membership.package.name}${membership.source === "TRIAL" ? " trial" : ""} is active until ${new Date(membership.endsAt).toLocaleDateString()}.${sessionsLeft == null ? "" : ` ${formatSessions(sessionsLeft)} left.`}`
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

        {membership?.status === "ACTIVE" ? (
          <View className="mb-5 gap-3 rounded-[24px] bg-white p-5">
            {sessionsLeft === 0 ? (
              <Text className="text-sm text-muted">You have booked all the sessions in your plan. Renew your plan or buy extra sessions to book more.</Text>
            ) : membership.package.access?.coachBooking !== false ? (
              <PrimaryButton title="Book a coaching session" onPress={() => navigation.navigate("Booking", { coachId, bookingKind: "STANDARD" })} />
            ) : null}
            {(commerce?.sessionCredits ?? 0) > 0 ? (
              <PrimaryButton title={`Use a session credit (${commerce?.sessionCredits} available)`}
                onPress={() => navigation.navigate("Booking", { coachId, bookingKind: "SESSION_CREDIT" })} />
            ) : null}
            {commerce?.checkoutAvailable && supportsRazorpay("SESSION_PACK") && commerce.packs.length > 0 ? (
              <View className="gap-2">
                <Text className="font-bold text-text">Extra coaching sessions</Text>
                {commerce.packs.map((pack) => (
                  <Pressable key={pack.size} accessibilityRole="button" className="flex-row justify-between rounded-xl border border-border p-3"
                    onPress={() => navigation.navigate("PaymentMethods", { product: { type: "SESSION_PACK", packSize: pack.size }, coachId })}>
                    <Text className="font-semibold text-text">{pack.size} sessions</Text>
                    <Text className="font-semibold text-primary">{formatPrice(pack.amountPaise / 100)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {commerce?.consultationAvailable && commerce.consultationVerification ? (
          <View className="mb-5 gap-2 rounded-[24px] bg-white p-5">
            <Text className="text-lg font-bold text-text">Free consultation</Text>
            <Text className="text-sm text-muted">One 30-minute consultation per phone number.</Text>
            <PrimaryButton title="Book free consultation" onPress={() => navigation.navigate("Booking", {
              coachId, bookingKind: "CONSULTATION", consultationVerification: commerce.consultationVerification ?? undefined,
              hasConsultationPhone: commerce.hasConsultationPhone
            })} />
          </View>
        ) : null}

        {packages.length && membership?.status === "ACTIVE" ? <Text className="mb-5 text-lg font-bold text-text">Renew or change your plan</Text> : null}

        {packages.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} selected={pkg.id === selectedId} onPress={() => setSelectedId(pkg.id)} />
        ))}
      </ScrollView>

      {selected && commerce?.checkoutAvailable && supportsRazorpay("MEMBERSHIP") ? (
        <View className={`border-t border-border bg-white px-5 pb-6 pt-4 ${WEB_CONTAINED_2XL}`}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-sm text-muted">{`${selected.name} · ${formatDuration(selected.durationMonths, selected.durationDays)}`}</Text>
            <Text className="text-lg font-bold text-text">{formatPrice(selected.price, selected.currency)}</Text>
          </View>
          <PrimaryButton title="Continue to payment" onPress={() => navigation.navigate("PaymentMethods", { product: { type: "MEMBERSHIP", packageId: selected.id }, coachId })} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

type CardProps = { pkg: MembershipPackage; selected: boolean; onPress: () => void };

function PackageCard({ pkg, selected, onPress }: CardProps) {
  const { background, text } = planColors(pkg.color);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{ borderColor: selected ? background : "transparent" }}
      className="mb-4 overflow-hidden rounded-[28px] border-2 bg-white shadow-soft shadow-slate-900/5"
    >
      <View className="flex-row items-start justify-between px-5 py-4" style={{ backgroundColor: background }}>
        <View className="flex-1 pr-3">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-xl font-bold" style={{ color: text }}>{pkg.name}</Text>
            {pkg.badge ? (
              <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: text }}>
                <Text className="text-[10px] font-bold uppercase tracking-[1px]" style={{ color: background }}>{pkg.badge}</Text>
              </View>
            ) : null}
          </View>
          <Text className="mt-1 text-xs" style={{ color: text }}>{`${formatDuration(pkg.durationMonths, pkg.durationDays)}${pkg.sessionCount ? ` · ${formatSessions(pkg.sessionCount)}` : ""}${pkg.tagline ? ` · ${pkg.tagline}` : ""}`}</Text>
        </View>
        <MaterialCommunityIcons name={selected ? "check-circle" : "checkbox-blank-circle-outline"} size={24} color={text} />
      </View>

      <View className="px-5 pb-5">
        <View className="mt-4 flex-row items-end">
          <Text className="text-3xl font-bold text-text">{formatPrice(pkg.durationDays ? pkg.price : pkg.pricePerMonth, pkg.currency)}</Text>
          {pkg.durationDays ? null : <Text className="mb-1 ml-1 text-sm text-muted">/ month</Text>}
        </View>

        <View className="mt-1 flex-row items-center">
          {pkg.originalPrice > pkg.price ? (
            <Text className="mr-2 text-sm text-slate-400 line-through">{formatPrice(pkg.originalPrice, pkg.currency)}</Text>
          ) : null}
          {pkg.durationDays || pkg.durationMonths === 1 ? null : <Text className="mr-2 text-sm font-semibold text-slate-700">{`${formatPrice(pkg.price, pkg.currency)} total`}</Text>}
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
      </View>
    </Pressable>
  );
}

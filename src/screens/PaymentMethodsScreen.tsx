import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";
import { RootStackParamList } from "@/types/navigation";
import {
  checkoutPackage,
  formatDuration,
  formatPrice,
  getPackages,
  type CheckoutResult,
  type MembershipPackage
} from "@/services/package.service";

type Brand = "VISA" | "MASTERCARD" | "UPI";

type PaymentMethod = {
  id: string;
  brand: Brand;
  last4: string;
  expiry?: string;
};

const BRANDS: Brand[] = ["VISA", "MASTERCARD", "UPI"];

const BRAND_ICON: Record<Brand, keyof typeof MaterialCommunityIcons.glyphMap> = {
  VISA: "credit-card-outline",
  MASTERCARD: "credit-card-outline",
  UPI: "qrcode"
};

function initialMethods(): PaymentMethod[] {
  return [
    { id: "pm-1", brand: "VISA", last4: "4242", expiry: "09/27" },
    { id: "pm-2", brand: "UPI", last4: "9821" }
  ];
}

export function PaymentMethodsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const packageId = useRoute<RouteProp<RootStackParamList, "PaymentMethods">>().params?.packageId;
  const isCheckout = Boolean(packageId);

  const [methods, setMethods] = useState<PaymentMethod[]>(initialMethods());
  const [selectedMethodId, setSelectedMethodId] = useState<string>("pm-1");
  const [pkg, setPkg] = useState<MembershipPackage>();
  const [isPaying, setIsPaying] = useState(false);
  const [order, setOrder] = useState<CheckoutResult>();
  const [isAdding, setIsAdding] = useState(false);
  const [brand, setBrand] = useState<Brand>("VISA");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");

  useEffect(() => {
    if (!packageId) return;
    getPackages()
      .then((items) => setPkg(items.find((p) => p.id === packageId)))
      .catch(() => notify("Could not load your plan", "Please go back and try again."));
  }, [packageId]);

  const selectedMethod = methods.find((m) => m.id === selectedMethodId) ?? methods[0];

  const handlePay = async () => {
    if (!packageId || !selectedMethod) {
      notify("Select a payment method", "Choose or add a payment method to continue.");
      return;
    }

    setIsPaying(true);
    try {
      const result = await checkoutPackage(packageId, selectedMethod.brand === "UPI" ? "UPI" : "CARD");
      setOrder(result);
      setPkg(result.package);
    } catch (err) {
      notify("Payment failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setIsPaying(false);
    }
  };

  const resetForm = () => {
    setBrand("VISA");
    setCardNumber("");
    setExpiry("");
  };

  const handleAdd = () => {
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 4) {
      notify("Enter a valid number", brand === "UPI" ? "Enter your UPI ID's linked number." : "Enter at least the last 4 digits of your card.");
      return;
    }

    const id = `pm-${Date.now()}`;
    setMethods((current) => [
      ...current,
      { id, brand, last4: digits.slice(-4), expiry: brand === "UPI" ? undefined : expiry.trim() || undefined }
    ]);
    setSelectedMethodId(id);
    resetForm();
    setIsAdding(false);
  };

  const handleRemove = (method: PaymentMethod) => {
    confirmAction(
      "Remove this payment method?",
      `This removes the ${method.brand === "UPI" ? "UPI ID" : method.brand.toLowerCase()} ending in ${method.last4}.`,
      () => setMethods((current) => current.filter((m) => m.id !== method.id)),
      "Remove"
    );
  };

  if (order) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background px-8" edges={["left", "right"]}>
        <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
          <MaterialCommunityIcons name="check-circle" size={44} color="#22C55E" />
        </View>
        <Text className="text-center text-2xl font-bold text-text">Order placed</Text>
        <Text className="mt-2 text-center text-sm leading-6 text-muted">
          {`${order.package.name} plan · ${formatPrice(order.amount, order.currency)}. Your payment is pending confirmation, and we will notify you once it is approved.`}
        </Text>
        <View className="mt-8 w-full max-w-sm">
          <PrimaryButton title="Back to home" onPress={() => navigation.navigate("MainTabs")} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">{isCheckout ? "Payment" : "Payment Methods"}</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">
          {isCheckout ? "Choose how you would like to pay." : "Manage the cards and UPI IDs used for coach sessions and bookings."}
        </Text>

        {isCheckout ? (
          <View className="mb-5 rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5">
            {pkg ? (
              <>
                <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-muted">Order summary</Text>
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="text-base font-semibold text-text">{`${pkg.name} · ${formatDuration(pkg.durationMonths, pkg.durationDays)}`}</Text>
                  {pkg.description ? <Text className="mt-1 text-sm text-muted">{pkg.description}</Text> : null}
                  <Text className="text-lg font-bold text-text">{formatPrice(pkg.price, pkg.currency)}</Text>
                </View>
                {pkg.discountPercent > 0 ? (
                  <Text className="mt-1 text-xs font-semibold text-emerald-600">
                    {`You save ${formatPrice(pkg.originalPrice - pkg.price, pkg.currency)} (${pkg.discountPercent}% OFF)`}
                  </Text>
                ) : null}
              </>
            ) : (
              <ActivityIndicator color="#2563EB" />
            )}
          </View>
        ) : null}

        {methods.length === 0 ? (
          <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-600">No payment methods added yet.</Text>
          </View>
        ) : (
          methods.map((method) => (
            <Pressable
              key={method.id}
              onPress={() => setSelectedMethodId(method.id)}
              className={`mb-3 flex-row items-center justify-between rounded-[24px] border bg-white p-4 shadow-soft shadow-slate-900/5 ${
                isCheckout && selectedMethod?.id === method.id ? "border-primary" : "border-white/80"
              }`}
            >
              <View className="flex-1 flex-row items-center pr-3">
                <View className="mr-3 h-11 w-11 items-center justify-center rounded-[16px] bg-primary/10">
                  <MaterialCommunityIcons name={BRAND_ICON[method.brand]} size={20} color="#2563EB" />
                </View>
                <View>
                  <Text className="text-sm font-semibold text-slate-900">
                    {method.brand === "UPI" ? "UPI" : method.brand.charAt(0) + method.brand.slice(1).toLowerCase()} •••• {method.last4}
                  </Text>
                  {method.expiry ? <Text className="mt-1 text-xs text-slate-500">Expires {method.expiry}</Text> : null}
                </View>
              </View>
              <Pressable onPress={() => handleRemove(method)} hitSlop={8} className="h-9 w-9 items-center justify-center rounded-full bg-slate-50">
                <MaterialCommunityIcons name="trash-can-outline" size={16} color="#F97316" />
              </Pressable>
            </Pressable>
          ))
        )}

        <Pressable
          onPress={() => setIsAdding(true)}
          className="mt-2 flex-row items-center justify-center rounded-[24px] border border-primary bg-white py-4"
        >
          <MaterialCommunityIcons name="plus" size={18} color="#2563EB" />
          <Text className="ml-2 text-sm font-semibold text-primary">Add Payment Method</Text>
        </Pressable>

        <Text className="mt-4 px-2 text-xs leading-5 text-slate-400">
          Payment methods are stored on this device for display purposes only.
        </Text>

        {isCheckout ? (
          <View className="mt-6">
            <PrimaryButton
              title={pkg ? `Pay ${formatPrice(pkg.price, pkg.currency)}` : "Pay"}
              onPress={handlePay}
              loading={isPaying}
              disabled={!pkg || !selectedMethod}
            />
          </View>
        ) : null}
      </ScrollView>

      <Modal visible={isAdding} transparent animationType="slide" onRequestClose={() => setIsAdding(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setIsAdding(false)}>
          <Pressable onPress={(e) => e.stopPropagation()} className="rounded-t-[32px] bg-white px-6 pb-8 pt-4">
            <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-slate-200" />
            <Text className="mb-4 text-xl font-bold tracking-tight text-text">Add Payment Method</Text>

            <View className="mb-4 flex-row flex-wrap">
              {BRANDS.map((option) => (
                <GoalChip key={option} label={option} selected={brand === option} onPress={() => setBrand(option)} />
              ))}
            </View>

            <InputField
              label={brand === "UPI" ? "UPI-linked Number" : "Card Number"}
              placeholder={brand === "UPI" ? "e.g. 9876543210" : "e.g. 4242 4242 4242 4242"}
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="numeric"
            />
            {brand !== "UPI" ? (
              <InputField label="Expiry (MM/YY)" placeholder="e.g. 09/27" value={expiry} onChangeText={setExpiry} />
            ) : null}

            <View className="mt-2">
              <PrimaryButton title="Save" onPress={handleAdd} />
            </View>
            <Pressable onPress={() => setIsAdding(false)} className="mt-3 items-center py-3">
              <Text className="text-sm font-semibold text-muted">Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

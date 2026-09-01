import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";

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
  const [methods, setMethods] = useState<PaymentMethod[]>(initialMethods());
  const [isAdding, setIsAdding] = useState(false);
  const [brand, setBrand] = useState<Brand>("VISA");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");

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

    setMethods((current) => [
      ...current,
      { id: `pm-${Date.now()}`, brand, last4: digits.slice(-4), expiry: brand === "UPI" ? undefined : expiry.trim() || undefined }
    ]);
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

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Payment Methods</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Manage the cards and UPI IDs used for coach sessions and bookings.</Text>

        {methods.length === 0 ? (
          <View className="mb-4 rounded-[28px] border border-dashed border-border bg-white p-5 shadow-soft shadow-slate-900/5">
            <Text className="text-sm text-slate-600">No payment methods added yet.</Text>
          </View>
        ) : (
          methods.map((method) => (
            <View
              key={method.id}
              className="mb-3 flex-row items-center justify-between rounded-[24px] border border-white/80 bg-white p-4 shadow-soft shadow-slate-900/5"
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
            </View>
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

import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { type RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { formatPrice } from "@/services/package.service";
import { getCheckout, getQuote, getRecentCheckouts, startCheckout, supportsRazorpay, type Checkout, type Quote } from "@/services/commerce.service";
import type { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList>;
const money = (paise: number, currency: string) => formatPrice(paise / 100, currency);
const labels = { PENDING: "Awaiting payment", SUCCESS: "Paid", FAILED: "Expired or cancelled", REFUNDED: "Refunded" };

export function PaymentMethodsScreen() {
  const navigation = useNavigation<Nav>();
  const params = useRoute<RouteProp<RootStackParamList, "PaymentMethods">>().params;
  const product = params?.product;
  const [promoInput, setPromoInput] = useState("");
  const [quote, setQuote] = useState<Quote>();
  const [order, setOrder] = useState<Checkout>();
  const [history, setHistory] = useState<Checkout[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pendingRequest = useRef<string | null>(null);
  const submitting = useRef(false);
  const mayBuy = !!product && supportsRazorpay(product.type);

  const updateHistory = useCallback(async () => {
    const items = await getRecentCheckouts();
    setHistory(items);
  }, []);

  useFocusEffect(useCallback(() => {
    updateHistory().catch(() => undefined);
  }, [updateHistory]));

  const loadQuote = useCallback(async (code?: string) => {
    if (!product || !mayBuy) return;
    setError("");
    setBusy(true);
    try {
      const priced = await getQuote(product, code);
      setQuote(priced);
      pendingRequest.current = null;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not calculate the checkout price.");
    } finally {
      setBusy(false);
    }
  }, [mayBuy, product]);

  useEffect(() => {
    setOrder(undefined);
    setQuote(undefined);
    setPromoInput("");
    pendingRequest.current = null;
    void loadQuote();
  }, [loadQuote]);

  async function prepare() {
    if (!product || !quote || !mayBuy || submitting.current) return;
    submitting.current = true;
    setError("");
    setBusy(true);
    try {
      pendingRequest.current ??= randomUUID();
      const result = await startCheckout(product, quote, pendingRequest.current);
      setOrder(result);
      setHistory((items) => [result, ...items.filter(({ id }) => id !== result.id)]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not prepare the checkout.");
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  async function checkPayment(id: string) {
    if (submitting.current) return;
    submitting.current = true;
    setError("");
    setBusy(true);
    try {
      const checked = await getCheckout(id);
      setOrder(checked);
      setHistory((items) => items.map((item) => item.id === id ? checked : item));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not check payment status.");
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  function openPayment(payment: Checkout) {
    const type = payment.purpose === "SESSION_PACK" ? "SESSION_PACK" : "MEMBERSHIP";
    if (!payment.checkoutUrl || !supportsRazorpay(type)) return;
    Linking.openURL(payment.checkoutUrl).catch(() => setError("Could not open Razorpay. Try opening checkout again."));
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 ${WEB_CONTAINED_2XL}`} contentContainerClassName="gap-4 px-5 pb-8 pt-2" keyboardShouldPersistTaps="handled">
        <Text className="text-3xl font-bold text-text">{product ? "Checkout" : "Payment history"}</Text>
        {error ? <Text accessibilityLiveRegion="polite" className="text-sm text-orange-600">{error}</Text> : null}
        {product && !mayBuy ? <Text className="text-sm text-muted">Checkout is unavailable in this build.</Text> : null}
        {quote && !order && mayBuy ? (
          <View className="gap-3 rounded-3xl bg-white p-5">
            <Text className="text-lg font-bold text-text">{quote.name}</Text>
            <InputField label="Promo code" placeholder="Enter a code" value={promoInput} autoCapitalize="characters" maxLength={24}
              onChangeText={setPromoInput} editable={!busy} />
            <Pressable disabled={busy} onPress={() => loadQuote(promoInput.trim() || undefined)}>
              <Text className="font-semibold text-primary">Apply code</Text>
            </Pressable>
            {quote.discountPaise > 0 ? (
              <Text className="text-sm text-muted">{quote.promoCode} · −{money(quote.discountPaise, quote.currency)}</Text>
            ) : null}
            <Text className="text-xl font-bold text-text">Total {money(quote.amountPaise, quote.currency)}</Text>
            <PrimaryButton title="Prepare Razorpay checkout" onPress={prepare} loading={busy} />
            <Pressable disabled={busy} onPress={() => loadQuote(quote.promoCode ?? undefined)}>
              <Text className="text-sm font-semibold text-primary">Refresh total</Text>
            </Pressable>
          </View>
        ) : null}
        {order ? (
          <View className="gap-3 rounded-3xl bg-white p-5">
            <Text className="text-lg font-bold text-text">{order.name}</Text>
            <Text className="text-text">{money(order.amountPaise, order.currency)} · {labels[order.status]}</Text>
            {order.transactionId ? <Text selectable className="text-xs text-muted">{order.transactionId}</Text> : null}
            {order.status === "PENDING" ? (
              <>
                {order.checkoutUrl && supportsRazorpay(order.purpose === "SESSION_PACK" ? "SESSION_PACK" : "MEMBERSHIP") ? (
                  <PrimaryButton title="Open Razorpay" onPress={() => openPayment(order)} disabled={busy} />
                ) : null}
                <PrimaryButton title="Check payment status" onPress={() => checkPayment(order.id)} loading={busy} />
              </>
            ) : null}
            {order.status === "SUCCESS" ? (
              <PrimaryButton title="Back to plans" onPress={() => navigation.navigate("Packages", { coachId: params?.coachId })} />
            ) : null}
            {order.status === "FAILED" && mayBuy ? (
              <PrimaryButton title="Start a new checkout" onPress={() => { setOrder(undefined); void loadQuote(quote?.promoCode ?? undefined); }} />
            ) : null}
          </View>
        ) : null}
        {history.length ? (
          <View className="gap-3 rounded-3xl bg-white p-5">
            <Text className="text-lg font-bold text-text">Recent payments</Text>
            {history.map((item) => (
              <Pressable key={item.id} disabled={busy} onPress={() => item.status === "PENDING" ? checkPayment(item.id) : setOrder(item)}>
                <Text className="font-semibold text-text">{item.name}</Text>
                <Text className="text-sm text-muted">{money(item.amountPaise, item.currency)} · {labels[item.status]}</Text>
              </Pressable>
            ))}
          </View>
        ) : !product ? <Text className="text-sm text-muted">No recent payments.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

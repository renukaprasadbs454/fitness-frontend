import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { type RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { formatDuration, formatPrice, formatSessions, getMembership, type MembershipStatus } from "@/services/package.service";
import { getCheckout, getQuote, getRecentCheckouts, startCheckout, supportsRazorpay, type Checkout, type Quote } from "@/services/commerce.service";
import type { RootStackParamList } from "@/types/navigation";
import { planColors } from "@/utils/planColor";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList>;
const money = (paise: number, currency: string) => formatPrice(paise / 100, currency);
const PAYMENT_CHECK_MS = 8000;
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
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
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

  // While a payment is open, pick up the result as soon as the client comes back from Razorpay.
  const pendingId = order?.status === "PENDING" ? order.id : undefined;
  useFocusEffect(useCallback(() => {
    if (!pendingId) return;
    let active = true;
    const check = () => {
      if (AppState.currentState !== "active") return;
      getCheckout(pendingId).then((checked) => {
        if (!active || checked.status === "PENDING") return;
        setOrder(checked);
        setHistory((items) => items.map((item) => item.id === pendingId ? checked : item));
      }).catch(() => undefined);
    };
    const timer = setInterval(check, PAYMENT_CHECK_MS);
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") check(); });
    return () => { active = false; clearInterval(timer); subscription.remove(); };
  }, [pendingId]));

  const paidPlan = order?.status === "SUCCESS" && order.purpose === "SUBSCRIPTION";
  useEffect(() => {
    if (paidPlan) getMembership().then(setMembership).catch(() => undefined);
  }, [paidPlan]);

  async function pay() {
    if (!product || !quote || !mayBuy || submitting.current) return;
    submitting.current = true;
    setError("");
    setBusy(true);
    try {
      pendingRequest.current ??= randomUUID();
      const result = await startCheckout(product, quote, pendingRequest.current);
      setOrder(result);
      setHistory((items) => [result, ...items.filter(({ id }) => id !== result.id)]);
      openPayment(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not start the payment.");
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
    Linking.openURL(payment.checkoutUrl).catch(() => setError("Could not open the payment page. Please try again."));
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
            <ProductSummary item={quote} />
            <InputField label="Promo code" placeholder="Enter a code" value={promoInput} autoCapitalize="characters" maxLength={24}
              onChangeText={setPromoInput} editable={!busy} rightAdornment={
                <Pressable accessibilityRole="button" disabled={busy || !promoInput.trim()} onPress={() => loadQuote(promoInput.trim())}>
                  <Text className={`font-semibold ${promoInput.trim() ? "text-primary" : "text-slate-400"}`}>Apply</Text>
                </Pressable>
              } />
            <PriceBreakdown item={quote} promoCode={quote.promoCode} onRemovePromo={busy ? undefined : () => { setPromoInput(""); void loadQuote(); }} />
            <PrimaryButton title={`Pay ${money(quote.amountPaise, quote.currency)}`} onPress={pay} loading={busy} />
            <Text className="text-center text-xs leading-5 text-muted">UPI, cards, net banking and wallets. Payments are handled securely by Razorpay.</Text>
          </View>
        ) : null}
        {order ? (
          <View className="gap-3 rounded-3xl bg-white p-5">
            {order.status === "SUCCESS" ? (
              <View className="items-center gap-2 py-2">
                <MaterialCommunityIcons name="check-circle" size={48} color="#22C55E" />
                <Text accessibilityLiveRegion="polite" className="text-2xl font-bold text-text">Payment successful</Text>
                <Text className="text-center text-sm leading-6 text-muted">
                  {order.purpose === "SESSION_PACK" ? "Your extra sessions are ready to book."
                    : membership?.status === "ACTIVE" ? `Your plan is active until ${new Date(membership.endsAt).toLocaleDateString()}.` : "Your plan is active."} A receipt is on its way to your email.
                </Text>
              </View>
            ) : null}
            <ProductSummary item={order} />
            <PriceBreakdown item={order} />
            {order.status === "SUCCESS" ? null : <Text className="text-sm font-semibold text-text">{labels[order.status]}</Text>}
            {order.transactionId ? <Text selectable className="text-xs text-muted">Payment ID: {order.transactionId}</Text> : null}
            {order.status === "PENDING" ? (
              <>
                <Text className="text-sm leading-6 text-muted">Finish paying on the Razorpay page. This screen updates by itself when the payment goes through.</Text>
                {order.checkoutUrl && supportsRazorpay(order.purpose === "SESSION_PACK" ? "SESSION_PACK" : "MEMBERSHIP") ? (
                  <PrimaryButton title="Open payment page" onPress={() => openPayment(order)} disabled={busy} />
                ) : null}
                <Pressable accessibilityRole="button" disabled={busy} onPress={() => checkPayment(order.id)} className="items-center py-2">
                  <Text className="font-semibold text-primary">{busy ? "Checking…" : "I have paid, check now"}</Text>
                </Pressable>
              </>
            ) : null}
            {order.status === "SUCCESS" ? (
              <PrimaryButton title="Book a session" onPress={() => navigation.navigate("Packages", { coachId: params?.coachId })} />
            ) : null}
            {order.status === "FAILED" && mayBuy ? (
              <PrimaryButton title="Try again" onPress={() => { setOrder(undefined); void loadQuote(quote?.promoCode ?? undefined); }} />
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

type PricedItem = Omit<Quote, "promoCode">;

function ProductSummary({ item }: { item: PricedItem }) {
  const details = item.packSize ? "Extra 1:1 sessions on top of your plan" : [
    item.durationMonths || item.durationDays ? formatDuration(item.durationMonths ?? 0, item.durationDays) : "",
    item.sessionCount ? formatSessions(item.sessionCount) : "Unlimited sessions"
  ].filter(Boolean).join(" · ");
  const { background, text } = planColors(item.color);
  return (
    <View className="rounded-2xl px-4 py-3" style={{ backgroundColor: background }}>
      <Text className="text-xl font-bold" style={{ color: text }}>{item.name}</Text>
      <Text className="mt-1 text-sm" style={{ color: text }}>{details}</Text>
    </View>
  );
}

function PriceBreakdown({ item, promoCode, onRemovePromo }: { item: PricedItem; promoCode?: string | null; onRemovePromo?: () => void }) {
  return (
    <View className="gap-2 border-t border-slate-100 pt-3">
      {item.discountPaise > 0 ? (
        <>
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Price</Text>
            <Text className="text-sm text-text">{money(item.basePaise, item.currency)}</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <View className="flex-row gap-3">
              <Text className="text-sm text-emerald-600">{promoCode ? `Promo code ${promoCode}` : "Promo code"}</Text>
              {onRemovePromo ? <Pressable accessibilityRole="button" onPress={onRemovePromo}><Text className="text-sm font-semibold text-primary">Remove</Text></Pressable> : null}
            </View>
            <Text className="text-sm font-semibold text-emerald-600">−{money(item.discountPaise, item.currency)}</Text>
          </View>
        </>
      ) : null}
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-bold text-text">Total</Text>
        <Text className="text-xl font-bold text-text">{money(item.amountPaise, item.currency)}</Text>
      </View>
    </View>
  );
}

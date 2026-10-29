import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { useAppStore } from "@/store/appStore";
import { getAuthErrorMessage, isAuthError, verifyResetCode } from "@/services/auth.service";

type Props = NativeStackScreenProps<RootStackParamList, "VerifyOtp">;

const RESEND_COOLDOWN_SECONDS = 30;

export function VerifyOtpScreen({ navigation, route }: Props) {
  const { email, purpose } = route.params;
  const verifyEmail = useAppStore((state) => state.verifyEmail);
  const resendOtp = useAppStore((state) => state.resendOtp);

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setCodeError("Enter the 6-digit code.");
      return;
    }

    setCodeError(undefined);
    setFormError(undefined);
    setIsSubmitting(true);

    try {
      if (purpose === "REGISTRATION") {
        await verifyEmail(email, code.trim());
        navigation.reset({ index: 0, routes: [{ name: "MainTabs", params: { screen: "Home" } }] });
        return;
      }

      // Check the code now so a wrong one never reaches the new-password screen.
      await verifyResetCode({ email, code: code.trim() });
      navigation.navigate("ResetPassword", { email, code: code.trim() });
    } catch (error) {
      setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Invalid or expired code."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setFormError(undefined);

    try {
      await resendOtp(email, purpose);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Unable to resend the code."));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthScreenLayout
      title="Verify Your Code"
      subtitle={`Enter the 6-digit verification code sent for ${email}.`}
    >
      <InputField
        label="Verification Code"
            placeholder="Enter the code from your email"
        value={code}
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, "").slice(0, 6));
          if (codeError) setCodeError(undefined);
        }}
        keyboardType="number-pad"
        maxLength={6}
        errorMessage={codeError}
      />
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Verify" onPress={handleVerify} loading={isSubmitting} />
      <Pressable onPress={handleResend} disabled={cooldown > 0 || isResending} className="mt-5 self-center">
        <Text className={`text-sm font-semibold ${cooldown > 0 ? "text-muted" : "text-primary"}`}>
          {cooldown > 0 ? `Resend code in ${cooldown}s` : isResending ? "Sending..." : "Resend code"}
        </Text>
      </Pressable>
      <Pressable onPress={() => navigation.goBack()} className="mt-4 self-center">
        <Text className="text-sm font-semibold text-primary">Back</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

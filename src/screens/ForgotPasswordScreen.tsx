import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { getAuthErrorMessage, isAuthError } from "@/services/auth.service";
import { useAppStore } from "@/store/appStore";

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPassword">;

export function ForgotPasswordScreen({ navigation }: Props) {
  const requestPasswordReset = useAppStore((state) => state.requestPasswordReset);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const handleReset = async () => {
    if (!email.trim()) {
      setEmailError("Email is required.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setFormError(undefined);
    setIsSubmitting(true);

    try {
      await requestPasswordReset(email.trim());
      navigation.navigate("VerifyOtp", { email: email.trim().toLowerCase(), purpose: "PASSWORD_RESET" });
    } catch (error) {
      setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Unable to send the verification code."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenLayout title="Reset Password" subtitle="We'll send a 6-digit verification code to your email so you can reset your password.">
      <InputField
        label="Email"
        placeholder="Enter your email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (emailError) {
            setEmailError(undefined);
          }
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        errorMessage={emailError}
      />
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Send Code" onPress={handleReset} loading={isSubmitting} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm font-semibold text-primary">Back to Login</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}


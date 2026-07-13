import { useState } from "react";
import { Pressable, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPassword">;

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();

  const handleReset = () => {
    if (!email.trim()) {
      setEmailError("Email is required.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    navigation.navigate("OtpVerification", { email: email.trim() });
  };

  return (
    <AuthScreenLayout title="Reset Password" subtitle="We'll simulate sending a reset link so you can keep moving through the app flow.">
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
      <PrimaryButton title="Send Reset Link" onPress={handleReset} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm font-semibold text-primary">Back to Login</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

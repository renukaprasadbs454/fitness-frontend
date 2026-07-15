import { useState } from "react";
import { Pressable, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "OtpVerification">;

export function OtpVerificationScreen({ navigation, route }: Props) {
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string>();

  const handleVerify = () => {
    if (!otp.trim()) {
      setOtpError("OTP is required.");
      return;
    }

    if (!/^\d{4,6}$/.test(otp.trim())) {
      setOtpError("Enter a valid 4 to 6 digit OTP.");
      return;
    }

    navigation.navigate("ResetPassword", { email: route.params.email });
  };

  return (
    <AuthScreenLayout
      title="Verify OTP"
      subtitle={`Enter the mock OTP sent to ${route.params.email} to continue resetting your password.`}
    >
      <InputField
        label="OTP"
        placeholder="Enter the OTP"
        value={otp}
        onChangeText={(text) => {
          setOtp(text.replace(/[^0-9]/g, ""));
          if (otpError) {
            setOtpError(undefined);
          }
        }}
        keyboardType="number-pad"
        maxLength={6}
        errorMessage={otpError}
      />
      <PrimaryButton title="Verify OTP" onPress={handleVerify} />
      <Pressable onPress={() => navigation.navigate("ForgotPassword")} className="mt-5 self-center">
        <Text className="text-sm font-semibold text-primary">Back to Forgot Password</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

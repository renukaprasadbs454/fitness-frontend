import { useState } from "react";
import { Alert, Pressable, Text } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { MIN_PASSWORD_LENGTH } from "@/constants/auth";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

type ResetErrors = {
  password?: string;
  confirmPassword?: string;
};

export function ResetPasswordScreen({ navigation, route }: Props) {
  const resetPassword = useAppStore((state) => state.resetPassword);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<ResetErrors>({});

  const handleResetPassword = () => {
    const nextErrors: ResetErrors = {};

    if (!password.trim()) {
      nextErrors.password = "New password is required.";
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = "Confirm password is required.";
    } else if (confirmPassword.length < MIN_PASSWORD_LENGTH) {
      nextErrors.confirmPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    resetPassword(route.params.email, password);
    Alert.alert("Success", "Password reset successfully.");
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }]
    });
  };

  return (
    <AuthScreenLayout
      title="Reset Password"
      subtitle={`Create a new password for ${route.params.email} using the same secure flow and existing account styling.`}
    >
      <InputField
        label="New Password"
        placeholder="Enter your new password"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (errors.password) {
            setErrors((current) => ({ ...current, password: undefined }));
          }
        }}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        textContentType="newPassword"
        errorMessage={errors.password}
        rightAdornment={
          <Pressable onPress={() => setShowPassword((current) => !current)} hitSlop={8}>
            <MaterialCommunityIcons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748B" />
          </Pressable>
        }
      />
      <InputField
        label="Confirm Password"
        placeholder="Confirm your new password"
        value={confirmPassword}
        onChangeText={(text) => {
          setConfirmPassword(text);
          if (errors.confirmPassword) {
            setErrors((current) => ({ ...current, confirmPassword: undefined }));
          }
        }}
        secureTextEntry={!showConfirmPassword}
        autoCapitalize="none"
        textContentType="newPassword"
        errorMessage={errors.confirmPassword}
        rightAdornment={
          <Pressable onPress={() => setShowConfirmPassword((current) => !current)} hitSlop={8}>
            <MaterialCommunityIcons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748B" />
          </Pressable>
        }
      />
      <PrimaryButton title="Reset Password" onPress={handleResetPassword} />
      <Pressable onPress={() => navigation.goBack()} className="mt-5 self-center">
        <Text className="text-sm font-semibold text-primary">Back to OTP Verification</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

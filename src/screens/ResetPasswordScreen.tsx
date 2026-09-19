import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { MIN_PASSWORD_LENGTH, getPasswordRuleError } from "@/constants/auth";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";
import { getAuthErrorMessage, isAuthError } from "@/services/auth.service";
import { notify } from "@/utils/alerts";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const handleResetPassword = async () => {
    const nextErrors: ResetErrors = {};

    if (!password.trim()) {
      nextErrors.password = "New password is required.";
    } else {
      const passwordRuleError = getPasswordRuleError(password);
      if (passwordRuleError) {
        nextErrors.password = passwordRuleError;
      }
    }

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = "Confirm password is required.";
    } else if (confirmPassword.length < MIN_PASSWORD_LENGTH) {
      nextErrors.confirmPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    setFormError(undefined);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await resetPassword({
        email: route.params.email,
        code: route.params.code,
        newPassword: password
      });

      if (result.session) {
        navigation.reset({
          index: 0,
          routes: [{ name: "MainTabs", params: { screen: "Home" } }]
        });
        return;
      }

      notify("Success", "Password reset successfully.");
      navigation.reset({
        index: 0,
        routes: [{ name: "Login" }]
      });
    } catch (error) {
      setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Unable to reset your password."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenLayout
      title="Reset Password"
      subtitle="Create a new password for your account."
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
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Reset Password" onPress={handleResetPassword} loading={isSubmitting} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm font-semibold text-primary">Back to Login</Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

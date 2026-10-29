import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";
import { MIN_PASSWORD_LENGTH } from "@/constants/auth";
import { getAuthErrorFieldErrors, getAuthErrorMessage, isAuthError } from "@/services/auth.service";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const login = useAppStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const handleLogin = async () => {
    const nextErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password.trim()) {
      nextErrors.password = "Password is required.";
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    setErrors(nextErrors);
    setFormError(undefined);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email, password);
      navigation.reset({
        index: 0,
        routes: [{ name: "MainTabs", params: { screen: "Home" } }]
      });
    } catch (error) {
      // The account exists but its email isn't verified yet: the server just sent a new code.
      if (isAuthError(error) && error.code === "EMAIL_NOT_VERIFIED") {
        navigation.navigate("VerifyOtp", { email: email.trim().toLowerCase(), purpose: "REGISTRATION" });
        return;
      }

      const fieldErrors = getAuthErrorFieldErrors(error);

      if (fieldErrors?.email) {
        setErrors((current) => ({ ...current, email: fieldErrors.email }));
      }

      if (fieldErrors?.password) {
        setErrors((current) => ({ ...current, password: fieldErrors.password }));
      }

      setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Incorrect email or password."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenLayout title="Welcome Back" subtitle="Log in to continue your fitness journey with your existing dashboard and coach tools.">
      <InputField
        label="Email"
        placeholder="Enter your email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (errors.email) {
            setErrors((current) => ({ ...current, email: undefined }));
          }
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        errorMessage={errors.email}
      />
      <InputField
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (errors.password) {
            setErrors((current) => ({ ...current, password: undefined }));
          }
        }}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        textContentType="password"
        errorMessage={errors.password}
        rightAdornment={
          <Pressable onPress={() => setShowPassword((current) => !current)} hitSlop={8}>
            <MaterialCommunityIcons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748B" />
          </Pressable>
        }
      />
      <Pressable onPress={() => navigation.navigate("ForgotPassword")} className="mb-5 self-end">
        <Text className="text-sm font-semibold text-primary">Forgot Password</Text>
      </Pressable>
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Login" onPress={handleLogin} loading={isSubmitting} />
      <Pressable onPress={() => navigation.navigate("Register")} className="mt-5 self-center">
        <Text className="text-sm text-muted">
          Don&apos;t have an account? <Text className="font-semibold text-primary">Register</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

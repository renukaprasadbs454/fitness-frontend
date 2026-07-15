import { useState } from "react";
import { Pressable, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";
import { MIN_PASSWORD_LENGTH } from "@/constants/auth";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const login = useAppStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = () => {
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

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const isValid = login(email, password);

      if (!isValid) {
        setErrors({ password: "Incorrect email or password." });
        setIsSubmitting(false);
        return;
      }

      navigation.reset({
        index: 0,
        routes: [{ name: "MainTabs", params: { screen: "Home" } }]
      });
    }, 450);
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
        secureTextEntry
        autoCapitalize="none"
        textContentType="password"
        errorMessage={errors.password}
      />
      <Pressable onPress={() => navigation.navigate("ForgotPassword")} className="mb-5 self-end">
        <Text className="text-sm font-semibold text-primary">Forgot Password</Text>
      </Pressable>
      <PrimaryButton title="Login" onPress={handleLogin} loading={isSubmitting} />
      <Pressable onPress={() => navigation.navigate("Register")} className="mt-5 self-center">
        <Text className="text-sm text-muted">
          Don&apos;t have an account? <Text className="font-semibold text-primary">Register</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

import { useState } from "react";
import { Pressable, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { MIN_PASSWORD_LENGTH } from "@/constants/auth";
import { useAppStore } from "@/store/appStore";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

type RegisterErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export function RegisterScreen({ navigation }: Props) {
  const registerAccount = useAppStore((state) => state.registerAccount);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});

  const handleCreateAccount = () => {
    const nextErrors: RegisterErrors = {};

    if (!name.trim()) {
      nextErrors.name = "Name is required.";
    }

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

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      registerAccount({ name, email, password });
      navigation.replace("Login");
    }
  };

  return (
    <AuthScreenLayout title="Create Account" subtitle="Set up a mock account to explore the premium coaching experience and app flow.">
      <InputField
        label="Name"
        placeholder="Enter your full name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (errors.name) {
            setErrors((current) => ({ ...current, name: undefined }));
          }
        }}
        autoCapitalize="words"
        errorMessage={errors.name}
      />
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
        placeholder="Create a password"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (errors.password) {
            setErrors((current) => ({ ...current, password: undefined }));
          }
        }}
        secureTextEntry
        autoCapitalize="none"
        textContentType="newPassword"
        errorMessage={errors.password}
      />
      <InputField
        label="Confirm Password"
        placeholder="Confirm your password"
        value={confirmPassword}
        onChangeText={(text) => {
          setConfirmPassword(text);
          if (errors.confirmPassword) {
            setErrors((current) => ({ ...current, confirmPassword: undefined }));
          }
        }}
        secureTextEntry
        autoCapitalize="none"
        textContentType="password"
        errorMessage={errors.confirmPassword}
      />
      <PrimaryButton title="Create Account" onPress={handleCreateAccount} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm text-muted">
          Already have an account? <Text className="font-semibold text-primary">Login</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

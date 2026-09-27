import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { getPasswordRuleError } from "@/constants/auth";
import { useAppStore } from "@/store/appStore";
import { getAuthErrorFieldErrors, getAuthErrorMessage, isAuthError } from "@/services/auth.service";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

type RegisterErrors = {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export function RegisterScreen({ navigation }: Props) {
  const registerAccount = useAppStore((state) => state.registerAccount);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();

  const handleCreateAccount = async () => {
    const nextErrors: RegisterErrors = {};

    if (!name.trim()) {
      nextErrors.name = "Name is required.";
    }

    if (!phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    } else if (!/^\+?[0-9]{10,15}$/.test(phone.replace(/\s+/g, ""))) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (!email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password.trim()) {
      nextErrors.password = "Password is required.";
    } else {
      const passwordRuleError = getPasswordRuleError(password);
      if (passwordRuleError) {
        nextErrors.password = passwordRuleError;
      }
    }

    if (!confirmPassword.trim()) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    // Repeat the first problem next to the button so it is visible without scrolling.
    setFormError(Object.values(nextErrors).find(Boolean));

    if (Object.keys(nextErrors).length === 0) {
      setIsSubmitting(true);

      try {
        const result = await registerAccount({ fullName: name, email, phone, password, role: "USER" });

        if (result.requiresVerification) {
          navigation.navigate("VerifyOtp", { email: result.email, purpose: "REGISTRATION" });
        } else if (result.session) {
          navigation.reset({
            index: 0,
            routes: [{ name: "MainTabs", params: { screen: "Home" } }]
          });
        } else {
          navigation.reset({ index: 0, routes: [{ name: "Login" }] });
        }
      } catch (error) {
        const fieldErrors = getAuthErrorFieldErrors(error);

        if (fieldErrors?.name) {
          setErrors((current) => ({ ...current, name: fieldErrors.name }));
        }

        if (fieldErrors?.email) {
          setErrors((current) => ({ ...current, email: fieldErrors.email }));
        }

        if (fieldErrors?.password) {
          setErrors((current) => ({ ...current, password: fieldErrors.password }));
        }

        if (fieldErrors?.confirmPassword) {
          setErrors((current) => ({ ...current, confirmPassword: fieldErrors.confirmPassword }));
        }

        setFormError(isAuthError(error) ? error.message : getAuthErrorMessage(error, "Unable to create your account."));
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <AuthScreenLayout title="Create Account" subtitle="Set up your account to continue into the premium coaching experience.">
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
        label="Phone"
        placeholder="Enter your phone number"
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          if (errors.phone) {
            setErrors((current) => ({ ...current, phone: undefined }));
          }
        }}
        keyboardType="phone-pad"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="telephoneNumber"
        errorMessage={errors.phone}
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
        placeholder="Confirm your password"
        value={confirmPassword}
        onChangeText={(text) => {
          setConfirmPassword(text);
          if (errors.confirmPassword) {
            setErrors((current) => ({ ...current, confirmPassword: undefined }));
          }
        }}
        secureTextEntry={!showConfirmPassword}
        autoCapitalize="none"
        textContentType="password"
        errorMessage={errors.confirmPassword}
        rightAdornment={
          <Pressable onPress={() => setShowConfirmPassword((current) => !current)} hitSlop={8}>
            <MaterialCommunityIcons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748B" />
          </Pressable>
        }
      />
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Create Account" onPress={handleCreateAccount} loading={isSubmitting} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm text-muted">
          Already have an account? <Text className="font-semibold text-primary">Login</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

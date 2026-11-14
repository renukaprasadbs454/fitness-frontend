import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthScreenLayout } from "@/components/AuthScreenLayout";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RootStackParamList } from "@/types/navigation";
import { getPasswordRuleError } from "@/constants/auth";
import { useAppStore } from "@/store/appStore";
import { getAuthErrorFieldErrors, getAuthErrorMessage, getCurrentPrivacyNotice, isAuthError, type CurrentLegalDocuments } from "@/services/auth.service";
import { notify } from "@/utils/alerts";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

type RegisterErrors = {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  privacy?: string;
  terms?: string;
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
  const [privacyNotice, setPrivacyNotice] = useState<CurrentLegalDocuments | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [openDocument, setOpenDocument] = useState<"privacy" | "terms" | null>(null);
  const [noticeLoading, setNoticeLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentPrivacyNotice().then((notice) => { if (active) setPrivacyNotice(notice); })
      .catch(() => { if (active) setFormError("The privacy notice could not be loaded. Please try again before creating your account."); })
      .finally(() => { if (active) setNoticeLoading(false); });
    return () => { active = false; };
  }, []);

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
    if (!privacyAccepted) nextErrors.privacy = "Please review and accept the privacy notice to continue.";
    if (!termsAccepted) nextErrors.terms = "Please review and accept the Terms and Conditions to continue.";
    if (!privacyNotice) nextErrors.privacy = "The current privacy notice is unavailable. Please try again later.";

    setErrors(nextErrors);
    // Repeat the first problem next to the button so it is visible without scrolling.
    setFormError(Object.values(nextErrors).find(Boolean));

    if (Object.keys(nextErrors).length === 0) {
      setIsSubmitting(true);

      try {
        const result = await registerAccount({ fullName: name, email, phone, password, role: "USER", privacyNoticeAccepted: true, privacyNoticeVersion: privacyNotice!.version, termsAccepted: true, termsVersion: privacyNotice!.termsVersion });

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
      <View className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <Text className="mb-3 font-semibold text-slate-900">Legal documents</Text>
        {noticeLoading ? <Text className="mb-3 text-sm text-slate-500">Loading the current documents…</Text> : null}
        {!noticeLoading && !privacyNotice ? <Text accessibilityRole="alert" className="mb-3 text-sm text-red-600">The current Privacy Policy and Terms are unavailable. Please try again later.</Text> : null}
        <View className="mb-3 flex-row flex-wrap items-center justify-between">
          <Text className="mr-2 flex-1 font-medium text-slate-800">{privacyNotice?.title || "Privacy Policy"}</Text>
          <Pressable disabled={!privacyNotice} accessibilityRole="button" onPress={() => setOpenDocument("privacy")} className="rounded-xl bg-blue-100 px-3 py-2"><Text className="font-semibold text-blue-700">Read policy</Text></Pressable>
        </View>
        <Pressable disabled={!privacyNotice} accessibilityRole="checkbox" accessibilityState={{ checked: privacyAccepted, disabled: noticeLoading || !privacyNotice }} onPress={() => setPrivacyAccepted((value) => !value)} className="mb-1 flex-row items-start">
          <MaterialCommunityIcons name={privacyAccepted ? "check-circle" : "check-circle-outline"} size={22} color={privacyAccepted ? "#2563EB" : "#64748B"} />
          <Text className="ml-2 flex-1 text-sm leading-5 text-slate-700">I have read and accept the Privacy Policy (version {privacyNotice?.version || "—"}).</Text>
        </Pressable>
        {errors.privacy ? <Text className="mb-2 ml-7 text-xs text-red-600">{errors.privacy}</Text> : null}
        <View className="mb-3 mt-2 flex-row flex-wrap items-center justify-between border-t border-slate-200 pt-3">
          <Text className="mr-2 flex-1 font-medium text-slate-800">{privacyNotice?.termsTitle || "Terms and Conditions"}</Text>
          <Pressable disabled={!privacyNotice?.termsBody} accessibilityRole="button" onPress={() => setOpenDocument("terms")} className="rounded-xl bg-violet-100 px-3 py-2"><Text className="font-semibold text-violet-700">Read terms</Text></Pressable>
        </View>
        <Pressable disabled={!privacyNotice?.termsBody} accessibilityRole="checkbox" accessibilityState={{ checked: termsAccepted, disabled: noticeLoading || !privacyNotice?.termsBody }} onPress={() => setTermsAccepted((value) => !value)} className="flex-row items-start">
          <MaterialCommunityIcons name={termsAccepted ? "check-circle" : "check-circle-outline"} size={22} color={termsAccepted ? "#2563EB" : "#64748B"} />
          <Text className="ml-2 flex-1 text-sm leading-5 text-slate-700">I have read and accept the Terms and Conditions (version {privacyNotice?.termsVersion || "—"}).</Text>
        </Pressable>
        {errors.terms ? <Text className="mt-1 ml-7 text-xs text-red-600">{errors.terms}</Text> : null}
      </View>
      <Modal visible={openDocument !== null} animationType="slide" transparent onRequestClose={() => setOpenDocument(null)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[86%] rounded-t-[28px] bg-white px-5 pb-8 pt-5">
            <View className="mb-3 flex-row items-center justify-between"><Text className="mr-3 flex-1 text-xl font-bold text-slate-900">{openDocument === "terms" ? privacyNotice?.termsTitle : privacyNotice?.title}</Text><Pressable accessibilityLabel="Close document" onPress={() => setOpenDocument(null)} className="rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Close</Text></Pressable></View>
            <Text className="mb-3 text-xs text-slate-500">{openDocument === "terms" ? `Version ${privacyNotice?.termsVersion || ""}` : `Version ${privacyNotice?.version || ""}`}</Text>
            <ScrollView className="min-h-32" contentContainerClassName="pb-4"><Text className="text-sm leading-6 text-slate-700">{openDocument === "terms" ? privacyNotice?.termsBody : privacyNotice?.body}</Text></ScrollView>
            <Pressable onPress={() => { if (openDocument === "terms") setTermsAccepted(true); else setPrivacyAccepted(true); setOpenDocument(null); }} className="mt-3 rounded-2xl bg-blue-600 px-4 py-4"><Text className="text-center font-bold text-white">Accept {openDocument === "terms" ? "Terms and Conditions" : "Privacy Policy"}</Text></Pressable>
          </View>
        </View>
      </Modal>
      {formError ? <View className="mb-4 rounded-[20px] bg-orange-50 px-4 py-3"><Text className="text-sm text-orange-600">{formError}</Text></View> : null}
      <PrimaryButton title="Create Account" onPress={handleCreateAccount} loading={isSubmitting} disabled={noticeLoading || !privacyNotice || !privacyNotice.termsBody} />
      <Pressable onPress={() => navigation.navigate("Login")} className="mt-5 self-center">
        <Text className="text-sm text-muted">
          Already have an account? <Text className="font-semibold text-primary">Login</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}

import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { deleteAccountWithCredentials } from "@/services/privacy.service";
import { confirmAction } from "@/utils/alerts";
import { BulletList, Heading, Paragraph, PublicLayout, Section, SUPPORT_EMAIL, WebLink } from "./PublicLayout";

const inputClass = "mb-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900";

export function DeleteAccountPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "deleting" | "deleted">("idle");

  const deleteAccount = async () => {
    setStatus("deleting");
    setError("");
    try {
      await deleteAccountWithCredentials(email, password);
      setPassword("");
      setStatus("deleted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your account could not be deleted. Please try again.");
      setStatus("idle");
    }
  };

  const submit = () => {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    confirmAction(
      "Delete your FitNerve account?",
      "This can't be undone. Your data, any remaining membership and any unused sessions will be lost.",
      () => void deleteAccount()
    );
  };

  return (
    <PublicLayout>
      <View className="w-full max-w-3xl self-center px-5 pb-16 pt-10">
        <Heading level={1} className="mb-5 text-4xl font-bold tracking-tight text-text">
          Delete your FitNerve account
        </Heading>
        {status === "deleted" ? (
          <Paragraph>Your FitNerve account has been deleted. You can now remove the app from your phone.</Paragraph>
        ) : (
          <>
            <Paragraph>Sign in below to permanently delete your account and its data. You can also do this in the app, under Profile, then Privacy.</Paragraph>
            <View className="max-w-md">
              <TextInput accessibilityLabel="Email" className={inputClass} placeholder="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} />
              <TextInput accessibilityLabel="Password" className={inputClass} placeholder="Password" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
              {error ? <Text accessibilityRole="alert" className="mb-3 text-sm text-red-700">{error}</Text> : null}
              <Pressable accessibilityRole="button" disabled={status === "deleting"} onPress={submit} className="rounded-2xl bg-red-600 px-4 py-3">
                <Text className="text-center text-base font-bold text-white">{status === "deleting" ? "Deleting…" : "Delete my account"}</Text>
              </Pressable>
            </View>
          </>
        )}

        <Section title="What is deleted">
          <Paragraph>These are deleted as soon as you confirm:</Paragraph>
          <BulletList
            items={[
              "Your profile, contact details and sign-in details",
              "Workouts, activity, steps, calories, weight and body measurements",
              "Progress photos and other files you uploaded",
              "Coach messages, sessions, notifications and support requests",
              "Any remaining membership and unused sessions"
            ]}
          />
        </Section>
        <Section title="What is kept">
          <Paragraph>If you have paid through FitNerve, we keep the payment, membership and session records for accounting and legal reasons, without your name, email or phone number.</Paragraph>
        </Section>
        <Section title="Need help?">
          <Paragraph>
            Coach accounts are closed by our team so clients can be moved first. If you are a coach, or can&apos;t sign in, email{" "}
            <WebLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</WebLink> from the address on your account.
          </Paragraph>
        </Section>
      </View>
    </PublicLayout>
  );
}

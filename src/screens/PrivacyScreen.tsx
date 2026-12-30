import { useCallback, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, Share, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { SectionHeader } from "@/components/SectionHeader";
import { useAppStore } from "@/store/appStore";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { confirmAction, notify } from "@/utils/alerts";
import { addPrivacyNominee, deleteMyAccount, getMyPrivacyExport, getPrivacyDashboard, removePrivacyNominee, setPrivacyConsent, submitPrivacyGrievance, submitPrivacyRequest, type PrivacyDashboard } from "@/services/privacy.service";
import { disablePushNotificationsFromSettings, enablePushNotificationsFromSettings } from "@/services/pushRegistration";

const initialState: PrivacyDashboard = { notice: null, purposes: [], currentConsents: {}, consentHistory: [], requests: [], grievances: [], nominees: [] };
const inputClass = "mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900";
const buttonClass = "rounded-2xl bg-blue-600 px-4 py-3";

export function PrivacyScreen() {
  const isClient = useAppStore((state) => state.authUser?.role === "USER");
  const logout = useAppStore((state) => state.logout);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [data, setData] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [requestSubject, setRequestSubject] = useState("");
  const [requestDetails, setRequestDetails] = useState("");
  const [grievanceSubject, setGrievanceSubject] = useState("");
  const [grievanceMessage, setGrievanceMessage] = useState("");
  const [nomineeName, setNomineeName] = useState("");
  const [nomineeEmail, setNomineeEmail] = useState("");
  const [nomineeRelationship, setNomineeRelationship] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await getPrivacyDashboard()); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load privacy settings."); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  const run = async (key: string, action: () => Promise<void>, success?: string) => {
    setBusy(key); setError("");
    try { await action(); await refresh(); if (success) notify("Done", success); }
    catch (e) { setError(e instanceof Error ? e.message : "The change could not be saved. Please try again."); }
    finally { setBusy(""); }
  };
  const deleteAccount = async () => {
    setBusy("deletion"); setDeleteError("");
    try {
      await deleteMyAccount(deletePassword);
      notify("Account deleted", "Your FitNerve account has been deleted.");
      await logout();
    } catch (e) { setDeleteError(e instanceof Error ? e.message : "Your account could not be deleted. Please try again."); }
    finally { setBusy(""); }
  };
  const confirmDeleteAccount = () => {
    if (!deletePassword) { setDeleteError("Enter your password to delete your account."); return; }
    confirmAction("Delete your account?", "This can't be undone. Your data, any remaining membership and any unused sessions will be lost.", () => void deleteAccount(), "Delete account");
  };
  const exportData = async (format: "JSON" | "CSV") => {
    setBusy("export"); setError("");
    try {
      const content = await getMyPrivacyExport(format.toLowerCase() as "json" | "csv");
      const serialized = format === "JSON" ? JSON.stringify(content, null, 2) : String(content);
      const filename = `fitnerve-my-data.${format.toLowerCase()}`;
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const blob = new Blob([serialized], { type: format === "JSON" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob); const link = document.createElement("a");
        link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      } else {
        await Share.share({ title: filename, message: serialized });
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Your data export could not be created."); }
    finally { setBusy(""); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />} className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Privacy &amp; Security</Text>
        <Text className="mb-5 text-sm leading-6 text-muted">Review how FitNerve uses your information and manage your privacy requests.</Text>
        {error ? <Text accessibilityRole="alert" className="mb-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</Text> : null}

        <SectionHeader title="Privacy Policy" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-2 text-base font-bold text-text">{data.notice?.title || "Privacy Policy"}</Text>
          {data.notice?.version ? <Text className="mb-2 text-xs text-muted">Version {data.notice.version}</Text> : null}
          <Text className="text-sm leading-6 text-slate-600">{data.notice?.body || "The current Privacy Policy is not available."}</Text>
        </View>

        <SectionHeader title="Terms and Conditions" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-2 text-base font-bold text-text">{data.notice?.termsTitle || "Terms and Conditions"}</Text>
          {data.notice?.termsVersion ? <Text className="mb-2 text-xs text-muted">Version {data.notice.termsVersion}</Text> : null}
          <Text className="text-sm leading-6 text-slate-600">{data.notice?.termsBody || "The current Terms and Conditions are not available."}</Text>
        </View>

        <SectionHeader title="Manage my consent" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-xs leading-5 text-slate-500">Essential processing is needed to provide the service. Optional choices can be changed any time. Notification permission also needs to be allowed by your phone.</Text>
          {data.purposes.map((purpose) => {
            const granted = Boolean(data.currentConsents[purpose.key]);
            return <View key={purpose.key} className="mb-3 flex-row items-center justify-between rounded-2xl border border-slate-100 p-3">
              <View className="mr-3 flex-1"><Text className="font-semibold text-slate-900">{purpose.name}{purpose.essential ? " · Essential" : ""}</Text><Text className="mt-1 text-xs leading-5 text-slate-500">{purpose.description}</Text></View>
              {purpose.essential ? <Text className="text-xs font-semibold text-slate-500">Required</Text> : <Pressable disabled={busy === purpose.key} accessibilityRole="switch" accessibilityState={{ checked: granted, disabled: busy === purpose.key }} onPress={() => void run(purpose.key, () => purpose.key === "notifications" ? (granted ? disablePushNotificationsFromSettings() : enablePushNotificationsFromSettings()) : setPrivacyConsent(purpose.key, !granted))} className={`rounded-xl px-3 py-2 ${granted ? "bg-emerald-100" : "bg-slate-100"}`}><Text className={`text-xs font-bold ${granted ? "text-emerald-700" : "text-slate-600"}`}>{granted ? "Allowed" : "Not allowed"}</Text></Pressable>}
            </View>;
          })}
          <Text className="mt-1 text-xs text-slate-500">Consent choices are kept with the notice version and timestamp.</Text>
        </View>

        <SectionHeader title="My personal data" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-sm leading-6 text-slate-600">Download the information associated with your account. The file is prepared for this request and is not stored as a public link.</Text>
          <View className="flex-row"><Pressable disabled={Boolean(busy)} onPress={() => void exportData("JSON")} className={`${buttonClass} mr-2 flex-1`}><Text className="text-center font-bold text-white">{busy === "export" ? "Preparing…" : "Download JSON"}</Text></Pressable><Pressable disabled={Boolean(busy)} onPress={() => void exportData("CSV")} className="flex-1 rounded-2xl bg-cyan-600 px-4 py-3"><Text className="text-center font-bold text-white">Download CSV</Text></Pressable></View>
        </View>

        <SectionHeader title="Correct my information" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-sm leading-6 text-slate-600">Edit profile fields directly in Edit Profile. Use this request for information you cannot correct yourself, and tell us what should be changed.</Text>
          <TextInput accessibilityLabel="Correction request subject" className={inputClass} placeholder="What needs correcting?" value={requestSubject} onChangeText={setRequestSubject} />
          <TextInput accessibilityLabel="Correction request details" className={`${inputClass} min-h-24`} multiline textAlignVertical="top" placeholder="Describe the correction" value={requestDetails} onChangeText={setRequestDetails} />
          <Pressable disabled={busy === "request"} onPress={() => { if (!requestSubject.trim() || !requestDetails.trim()) { setError("Add a subject and explain the correction first."); return; } void run("request", async () => { await submitPrivacyRequest({ type: "CORRECTION", subject: requestSubject, details: requestDetails }); setRequestSubject(""); setRequestDetails(""); }, "Your correction request was submitted."); }} className={buttonClass}><Text className="text-center font-bold text-white">Send correction request</Text></Pressable>
        </View>

        <SectionHeader title="Delete my account" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          {isClient ? <>
            <Text className="mb-3 text-sm leading-6 text-slate-600">This permanently deletes your profile, workouts, progress photos, messages and sessions straight away. Any remaining membership and unused sessions are lost. If you have paid through FitNerve, we keep the payment records without your personal details.</Text>
            <TextInput accessibilityLabel="Password to delete your account" className={inputClass} placeholder="Enter your password" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={deletePassword} onChangeText={setDeletePassword} />
            {deleteError ? <Text accessibilityRole="alert" className="mb-3 text-sm text-red-700">{deleteError}</Text> : null}
            <Pressable accessibilityRole="button" disabled={Boolean(busy)} onPress={confirmDeleteAccount} className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3"><Text className="text-center font-bold text-red-700">{busy === "deletion" ? "Deleting…" : "Delete my account"}</Text></Pressable>
          </> : <>
            <Text className="mb-3 text-sm leading-6 text-slate-600">Coach accounts are closed by the FitNerve team so your clients can be moved first. Submitting here does not immediately erase your account.</Text>
            <Pressable onPress={() => confirmAction("Request account deletion?", "This submits a review request. Your account and data will not be erased until the request is verified and the deletion process is approved.", () => void run("deletion", () => submitPrivacyRequest({ type: "DELETION", subject: "Account deletion request", details: "I request review and deletion of my FitNerve account and personal data, subject to applicable legal retention requirements." }), "Submit request"))} className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3"><Text className="text-center font-bold text-red-700">Request account deletion</Text></Pressable>
          </>}
        </View>

        <SectionHeader title="Privacy grievance" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <TextInput accessibilityLabel="Grievance subject" className={inputClass} placeholder="Subject" value={grievanceSubject} onChangeText={setGrievanceSubject} />
          <TextInput accessibilityLabel="Grievance message" className={`${inputClass} min-h-24`} multiline textAlignVertical="top" placeholder="How can we help with your privacy concern?" value={grievanceMessage} onChangeText={setGrievanceMessage} />
          <Pressable onPress={() => { if (!grievanceSubject.trim() || !grievanceMessage.trim()) { setError("Add a subject and message for your grievance."); return; } void run("grievance", async () => { await submitPrivacyGrievance({ subject: grievanceSubject, message: grievanceMessage }); setGrievanceSubject(""); setGrievanceMessage(""); }, "Your grievance was submitted."); }} className={buttonClass}><Text className="text-center font-bold text-white">Submit grievance</Text></Pressable>
          <Text className="mt-3 text-xs text-slate-500">You can also contact fitnervesupport@gmail.com.</Text>
        </View>

        <SectionHeader title="Nominees" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="mb-3 text-sm leading-6 text-slate-600">Add a person you want considered to act on your behalf where the law allows. A nominee is not authorized until identity and authority are verified.</Text>
          {data.nominees.map((nominee) => <View key={nominee.id} className="mb-2 flex-row items-center justify-between rounded-2xl border border-slate-100 p-3"><View className="flex-1"><Text className="font-semibold text-slate-900">{nominee.fullName}</Text><Text className="text-xs text-slate-500">{nominee.email} · {nominee.relationship} · {nominee.verifiedAt ? "Verified" : "Not verified"}</Text></View><Pressable accessibilityLabel={`Remove nominee ${nominee.fullName}`} onPress={() => void run(`nominee-${nominee.id}`, () => removePrivacyNominee(nominee.id))}><Text className="font-semibold text-red-600">Remove</Text></Pressable></View>)}
          <TextInput accessibilityLabel="Nominee name" className={inputClass} placeholder="Full name" value={nomineeName} onChangeText={setNomineeName} />
          <TextInput accessibilityLabel="Nominee email" className={inputClass} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" value={nomineeEmail} onChangeText={setNomineeEmail} />
          <TextInput accessibilityLabel="Nominee relationship" className={inputClass} placeholder="Relationship" value={nomineeRelationship} onChangeText={setNomineeRelationship} />
          <Pressable onPress={() => { if (!nomineeName.trim() || !nomineeEmail.trim() || !nomineeRelationship.trim()) { setError("Enter the nominee’s name, email, and relationship."); return; } void run("nominee-add", async () => { await addPrivacyNominee({ fullName: nomineeName, email: nomineeEmail, relationship: nomineeRelationship }); setNomineeName(""); setNomineeEmail(""); setNomineeRelationship(""); }, "Nominee added; verification is still required."); }} className="rounded-2xl bg-violet-600 px-4 py-3"><Text className="text-center font-bold text-white">Add nominee</Text></Pressable>
        </View>

        <SectionHeader title="Privacy request history" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          {[...data.requests.map((x) => ({ ...x, kind: x.type })), ...data.grievances.map((x) => ({ ...x, kind: `Grievance ${x.reference}` }))].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => <View key={item.id} className="mb-3 border-b border-slate-100 pb-3"><View className="flex-row justify-between"><Text className="font-semibold text-slate-900">{item.kind} · {item.status.replaceAll("_", " ")}</Text><Text className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</Text></View><Text className="mt-1 text-sm text-slate-600">{item.subject}</Text>{item.response ? <Text className="mt-2 text-sm text-emerald-700">Response: {item.response}</Text> : null}</View>)}
          {[...data.requests, ...data.grievances].length === 0 ? <Text className="text-sm text-slate-500">No privacy requests submitted yet.</Text> : null}
          <Text className="mb-2 mt-2 font-semibold text-slate-800">Consent history</Text>
          {data.consentHistory.slice(0, 20).map((item) => <Text key={item.id} className="mb-1 text-xs text-slate-500">{item.granted ? "Allowed" : "Withdrawn"} · {item.purpose.name} · notice {item.notice.version} · {new Date(item.createdAt).toLocaleString()}</Text>)}
        </View>
        <View className="mb-4 rounded-[26px] bg-white p-5"><Text className="text-sm leading-6 text-slate-600">For privacy help, contact fitnervesupport@gmail.com. Privacy requests are reviewed by the FitNerve team.</Text></View>
      </ScrollView>
    </SafeAreaView>
  );
}

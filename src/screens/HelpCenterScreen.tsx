import { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import {
  SUPPORT_CATEGORIES,
  createSupportTicket,
  getMySupportTickets,
  updateSupportTicket,
  type SupportCategory,
  type SupportStatus,
  type SupportTicket
} from "@/services/engagement.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { notify } from "@/utils/alerts";
import { OFFICIAL_EMAIL, SUPPORT_EMAIL } from "@/constants/contact";

type Faq = { question: string; answer: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string };

const FAQS: Faq[] = [
  {
    question: "How do I book an appointment with a coach?",
    answer: "Go to the Appointments tab, pick a coach from Coaches, choose an available day and time slot, then confirm. You'll see it under Upcoming Schedule and on your Home screen.",
    icon: "calendar-account",
    color: "#2563EB"
  },
  {
    question: "Where do I find the link to join my session?",
    answer: "Once your coach adds a meeting link, a Join meeting button appears on the session in Appointments and on your Home screen. You'll also get a notification when the link is ready.",
    icon: "video-outline",
    color: "#059669"
  },
  {
    question: "Can I reschedule or cancel a booked appointment?",
    answer: "Yes. Open it from Upcoming Schedule and use the edit (pencil) or delete (trash) icon to change the title/duration or cancel it.",
    icon: "calendar-edit",
    color: "#0EA5E9"
  },
  {
    question: "What if I have a problem with my coach?",
    answer: "Open the coach from Coaches and tap \"Report a problem with this coach\". Our team reviews every report and can move you to a different coach.",
    icon: "flag-outline",
    color: "#DC2626"
  },
  {
    question: "Why don't I see my steps for today?",
    answer: "Step tracking relies on Health Connect (Android) syncing in the background. Open the Activity tab and tap Sync to pull the latest count manually.",
    icon: "shoe-print",
    color: "#F97316"
  },
  {
    question: "Is my data shared with anyone?",
    answer: "Only coaches you book with or are assigned to, and people you exchange workouts with, can see relevant details. See the Privacy section under Settings for the full breakdown.",
    icon: "shield-lock-outline",
    color: "#22C55E"
  }
];

const STATUS_STYLE: Record<SupportStatus, { label: string; bg: string; fg: string }> = {
  OPEN: { label: "Open", bg: "#FEF3C7", fg: "#B45309" },
  IN_PROGRESS: { label: "In progress", bg: "#DBEAFE", fg: "#1D4ED8" },
  RESOLVED: { label: "Resolved", bg: "#DCFCE7", fg: "#15803D" },
  CLOSED: { label: "Closed", bg: "#F1F5F9", fg: "#475569" }
};

function FaqItem({ question, answer, icon, color }: Faq) {
  const [open, setOpen] = useState(false);

  return (
    <Pressable
      onPress={() => setOpen((v) => !v)}
      className="mb-3 rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5"
    >
      <View className="flex-row items-center">
        <View className="mr-3 h-9 w-9 items-center justify-center rounded-[12px]" style={{ backgroundColor: `${color}15` }}>
          <MaterialCommunityIcons name={icon} size={16} color={color} />
        </View>
        <Text className="flex-1 pr-3 text-sm font-semibold text-slate-900">{question}</Text>
        <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={20} color="#94A3B8" />
      </View>
      {open ? <Text className="mt-3 text-sm leading-6 text-slate-600">{answer}</Text> : null}
    </Pressable>
  );
}

function TicketItem({
  ticket,
  onEdit
}: {
  ticket: SupportTicket;
  onEdit: () => void;
}) {
  const style = STATUS_STYLE[ticket.status];
  // Support can no longer be edited once it has replied or started working on it.
  const canEdit = ticket.status === "OPEN" && !ticket.adminReply;
  return (
    <View className="mb-3 rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-start justify-between">
        <Text className="flex-1 pr-3 text-sm font-semibold text-slate-900">{ticket.subject}</Text>
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: style.bg }}>
          <Text className="text-xs font-semibold" style={{ color: style.fg }}>{style.label}</Text>
        </View>
      </View>
      <Text className="mt-1 text-xs text-slate-400">{new Date(ticket.createdAt).toLocaleString()}</Text>
      <Text className="mt-2 text-sm leading-6 text-slate-600" numberOfLines={3}>{ticket.message}</Text>
      {ticket.adminReply ? (
        <View className="mt-3 rounded-2xl bg-blue-50 p-3">
          <Text className="text-xs font-semibold uppercase tracking-[0.5px] text-primary">Reply from FitNerve</Text>
          <Text className="mt-1 text-sm leading-6 text-slate-700">{ticket.adminReply}</Text>
        </View>
      ) : null}
      {canEdit ? (
        <View className="mt-3 border-t border-slate-100 pt-3">
          <Pressable
            onPress={onEdit}
            accessibilityRole="button"
            accessibilityLabel={`Edit request ${ticket.subject}`}
            className="flex-row items-center justify-center rounded-2xl bg-blue-50 py-2.5"
          >
            <MaterialCommunityIcons name="pencil-outline" size={15} color="#1D4ED8" />
            <Text className="ml-1.5 text-sm font-semibold text-primary">Edit Request</Text>
          </Pressable>
        </View>
      ) : (
        <Text className="mt-2 text-center text-[11px] text-slate-400">Editing is closed once support has replied.</Text>
      )}
    </View>
  );
}

export function HelpCenterScreen() {
  const [category, setCategory] = useState<SupportCategory>("GENERAL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(true);

  const loadTickets = useCallback(() => {
    getMySupportTickets()
      .then(setTickets)
      .catch(() => undefined)
      .finally(() => setIsLoadingTickets(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets])
  );

  const resetForm = () => {
    setEditingId(undefined);
    setSubject("");
    setMessage("");
    setCategory("GENERAL");
    setFormError(undefined);
  };

  const startEdit = (ticket: SupportTicket) => {
    setEditingId(ticket.id);
    setCategory(ticket.category);
    setSubject(ticket.subject);
    setMessage(ticket.message);
    setFormError(undefined);
  };


  const submit = async () => {
    if (subject.trim().length < 3) {
      setFormError("Add a short subject (at least 3 characters).");
      return;
    }
    if (message.trim().length < 10) {
      setFormError("Describe the problem in a few words (at least 10 characters).");
      return;
    }
    setFormError(undefined);
    setIsSending(true);
    try {
      if (editingId) {
        await updateSupportTicket(editingId, { category, subject: subject.trim(), message: message.trim() });
        resetForm();
        loadTickets();
        notify("Request updated", "Your changes have been saved.");
      } else {
        await createSupportTicket({ category, subject: subject.trim(), message: message.trim() });
        resetForm();
        loadTickets();
        notify("Request sent", "Our team will reply here and send you a notification.");
      }
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Couldn't send your request. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2" keyboardShouldPersistTaps="handled">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Help Center</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Answers to common questions, and a direct line to our support team.</Text>

        <SectionHeader title="Contact Support" />
        <View className="mb-4 rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="mb-2 text-xs font-semibold uppercase tracking-[0.5px] text-slate-500">Topic</Text>
          <View className="flex-row flex-wrap">
            {SUPPORT_CATEGORIES.map((c) => (
              <GoalChip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
            ))}
          </View>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Subject"
            placeholderTextColor="#64748B"
            maxLength={150}
            selectionColor="#2563EB"
            style={{ color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 16, paddingHorizontal: 16, paddingVertical: 14 }}
            className="mt-3 rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-slate-900"
          />
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="How can we help?"
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={5}
            maxLength={4000}
            textAlignVertical="top"
            selectionColor="#2563EB"
            style={{ color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 16, paddingHorizontal: 16, paddingVertical: 14, minHeight: 120 }}
            className="mt-3 min-h-[120px] rounded-2xl border border-border bg-slate-50 px-4 py-3.5 text-base text-slate-900"
          />
          {formError ? <Text className="mt-2 text-sm text-red-600">{formError}</Text> : null}
          <View className="mt-4">
            <PrimaryButton icon="send" title={editingId ? "Save Changes" : "Send Request"} onPress={submit} loading={isSending} />
            {editingId ? (
              <Pressable onPress={resetForm} className="mt-3 items-center py-2">
                <Text className="text-sm font-semibold text-muted">Cancel editing</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <SectionHeader title="My Requests" />
        {isLoadingTickets ? <ActivityIndicator color="#2563EB" /> : null}
        {!isLoadingTickets && tickets.length === 0 ? (
          <Text className="mb-4 text-sm text-muted">You haven't contacted support yet.</Text>
        ) : null}
        {tickets.map((ticket) => (
          <TicketItem key={ticket.id} ticket={ticket} onEdit={() => startEdit(ticket)} />
        ))}

        <SectionHeader title="Frequently Asked Questions" />
        {FAQS.map((faq) => (
          <FaqItem key={faq.question} {...faq} />
        ))}

        <SectionHeader title="Other Ways to Reach Us" />
        <Pressable
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("FitNerve Support Request")}`)}
          className="mb-3 flex-row items-center rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5"
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-[16px] bg-primary/10">
            <MaterialCommunityIcons name="email-outline" size={20} color="#2563EB" />
          </View>
          <View>
            <Text className="text-sm font-semibold text-slate-900">Email Support</Text>
            <Text className="mt-1 text-sm text-slate-500">{SUPPORT_EMAIL}</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => Linking.openURL(`mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent("FitNerve General Inquiry")}`)}
          className="mb-3 flex-row items-center rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5"
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-[16px] bg-primary/10">
            <MaterialCommunityIcons name="email-outline" size={20} color="#2563EB" />
          </View>
          <View>
            <Text className="text-sm font-semibold text-slate-900">General Inquiries</Text>
            <Text className="mt-1 text-sm text-slate-500">{OFFICIAL_EMAIL}</Text>
          </View>
        </Pressable>

        <View className="mb-3 flex-row items-center rounded-[24px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-[16px] bg-primary/10">
            <MaterialCommunityIcons name="clock-outline" size={20} color="#2563EB" />
          </View>
          <View>
            <Text className="text-sm font-semibold text-slate-900">Response Time</Text>
            <Text className="mt-1 text-sm text-slate-500">We typically reply within 1–2 business days.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

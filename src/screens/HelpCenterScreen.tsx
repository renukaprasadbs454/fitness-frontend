import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { SectionHeader } from "@/components/SectionHeader";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

const SUPPORT_EMAIL = "support@fitnerve.app";

type Faq = { question: string; answer: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string };

const FAQS: Faq[] = [
  {
    question: "How do I book an appointment with a coach?",
    answer: "Go to the Appointments tab, pick a coach from Coaches, choose an available day and time slot, then confirm. You'll see it under Upcoming Schedule and on your Home screen.",
    icon: "calendar-account",
    color: "#2563EB"
  },
  {
    question: "Can I reschedule or cancel a booked appointment?",
    answer: "Yes. Open it from Upcoming Schedule and use the edit (pencil) or delete (trash) icon to change the title/duration or cancel it.",
    icon: "calendar-edit",
    color: "#0EA5E9"
  },
  {
    question: "How does assigning a workout to someone else work?",
    answer: "From Workouts, tap Assign Workout, search for the person by name or email, then send them a workout from the library or build a custom one. They'll see it under \"Assigned to You\" and can edit or remove it from their own list too.",
    icon: "dumbbell",
    color: "#7C3AED"
  },
  {
    question: "Why don't I see my steps for today?",
    answer: "Step tracking relies on Health Connect (Android) syncing in the background. Open the Activity tab and tap Sync to pull the latest count manually.",
    icon: "shoe-print",
    color: "#F97316"
  },
  {
    question: "How do I change my BMI, weight, or goal?",
    answer: "Go to Profile > Edit Profile to update your details, or use the BMI/Calorie calculators from the Home screen's Quick Actions to recalculate.",
    icon: "scale-bathroom",
    color: "#EF4444"
  },
  {
    question: "Is my data shared with anyone?",
    answer: "Only coaches you book with and people you exchange workouts with can see relevant details. See the Privacy section under Settings for the full breakdown.",
    icon: "shield-lock-outline",
    color: "#22C55E"
  }
];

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

export function HelpCenterScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Help Center</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Answers to common questions, and how to reach us for everything else.</Text>

        <SectionHeader title="Frequently Asked Questions" />
        {FAQS.map((faq) => (
          <FaqItem key={faq.question} {...faq} />
        ))}

        <SectionHeader title="Still Need Help?" />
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

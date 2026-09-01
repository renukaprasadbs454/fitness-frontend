import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { SectionHeader } from "@/components/SectionHeader";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Section = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
};

const SECTIONS: Section[] = [
  {
    icon: "database-outline",
    title: "Data We Collect",
    body: "Your profile details (name, email, goals), workout and step activity, BMI and progress photos, appointment bookings, and any messages you send to coaches within the app."
  },
  {
    icon: "cog-outline",
    title: "How We Use Your Data",
    body: "To personalize workout recommendations, track your progress over time, remind you about scheduled workouts and appointments, and let coaches you book with see the context they need to help you."
  },
  {
    icon: "account-group-outline",
    title: "Sharing With Coaches & Other Users",
    body: "A coach you book an appointment with can see your name, email, and appointment details. Anyone you explicitly assign a workout to (or who assigns one to you) can see that workout and your name/email — nothing else is shared without your action."
  },
  {
    icon: "shield-lock-outline",
    title: "Data Security",
    body: "Passwords are hashed, sessions use short-lived access tokens with refresh rotation, and media you upload is served through signed, time-limited URLs rather than public links."
  },
  {
    icon: "delete-outline",
    title: "Data Retention & Deletion",
    body: "Your activity, workout, and appointment history is retained while your account is active so your progress stays intact. Contact support to request a full export or deletion of your data."
  },
  {
    icon: "gavel",
    title: "Your Rights",
    body: "You can edit or remove your profile details at any time from Edit Profile, and you can modify or delete any workout you've assigned or been assigned. Reach out via Help Center for anything else."
  }
];

export function PrivacyScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-16 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Privacy</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">How your data is collected, used, and protected in FitNerve.</Text>

        {SECTIONS.map((section) => (
          <View key={section.title} className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
            <View className="mb-2 flex-row items-center">
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-[14px] bg-primary/10">
                <MaterialCommunityIcons name={section.icon} size={18} color="#2563EB" />
              </View>
              <Text className="flex-1 text-base font-bold text-text">{section.title}</Text>
            </View>
            <Text className="text-sm leading-6 text-slate-600">{section.body}</Text>
          </View>
        ))}

        <SectionHeader title="Questions?" />
        <View className="mb-4 rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <Text className="text-sm leading-6 text-slate-600">
            Visit the Help Center to reach our support team about privacy or data requests.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

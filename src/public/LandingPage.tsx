import { Image, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@/components/Icon";
import { gradients } from "@/theme/gradients";
import { APP_PATH, BulletList, Heading, OFFICIAL_EMAIL, Paragraph, PUBLIC_LINKS, PublicLayout, WebLink, useIsWide } from "./PublicLayout";

// Every feature listed here exists in the app today (src/screens + src/services).
// Keep this list honest — Google's reviewers compare it against the product.
const FEATURES: Array<{ icon: keyof typeof MaterialCommunityIcons.glyphMap; title: string; body: string }> = [
  {
    icon: "dumbbell",
    title: "Workouts",
    body: "Browse workout programs, build your own custom workouts, follow guided exercise videos and keep track of scheduled sessions."
  },
  {
    icon: "chart-line",
    title: "Progress tracking",
    body: "Log measurements, calculate BMI and calorie targets, and keep transformation photos to see how far you've come."
  },
  {
    icon: "shoe-print",
    title: "Activity & steps",
    body: "On Android, FitNerve can read your daily step count from Health Connect (with your permission) to build activity reports."
  },
  {
    icon: "account-group-outline",
    title: "Coaches & appointments",
    body: "Find a coach, book and manage sessions, receive assigned workouts and chat with your coach inside the app."
  },
  {
    icon: "calendar-sync-outline",
    title: "Google Calendar (optional)",
    body: "Connect your Google Calendar to see your upcoming events next to your FitNerve appointments and workouts in one agenda."
  },
  {
    icon: "book-open-variant",
    title: "Content & reminders",
    body: "Read articles, workout tips and nutrition tips, and get in-app reminders for upcoming workouts and appointments."
  }
];

export function LandingPage() {
  const isWide = useIsWide();

  return (
    <PublicLayout>
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View className={`w-full max-w-5xl self-center px-5 ${isWide ? "py-20" : "py-12"}`}>
          {/* Phone layout keeps children stretched (never `items-center` here: a
              centred Text takes its max-content width and overflows the viewport). */}
          <View className={isWide ? "flex-row items-center" : ""}>
            <View className={`items-center justify-center rounded-[32px] bg-white/15 ${isWide ? "mr-8 h-32 w-32" : "mb-6 h-24 w-24 self-center"}`}>
              <Image source={require("../../assets/images/Fitnerve.png")} alt="FitNerve logo" resizeMode="contain" style={{ width: isWide ? 96 : 72, height: isWide ? 96 : 72 }} />
            </View>
            <View className="flex-1">
              <Heading level={1} className={`font-bold tracking-tight text-white ${isWide ? "text-6xl" : "text-5xl text-center"}`}>
                FitNerve
              </Heading>
              <Text className={`mt-2 text-lg font-semibold text-sky-100 ${isWide ? "" : "text-center"}`}>Transform Your Fitness Journey</Text>
              <Text className={`mt-4 max-w-2xl text-base leading-7 text-sky-50 ${isWide ? "" : "text-center"}`}>
                FitNerve is a fitness and wellness application that helps you manage your workouts, track your activity and progress, work with
                coaches, and optionally connect services such as Google Calendar and Health Connect.
              </Text>
              <View className={`mt-7 flex-row flex-wrap ${isWide ? "" : "justify-center"}`}>
                <WebLink href={APP_PATH} className="mb-3 mr-3 rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900">
                  Open FitNerve
                </WebLink>
                <WebLink href={PUBLIC_LINKS.privacy} className="mb-3 mr-3 rounded-full border border-white/50 px-6 py-3 text-base font-semibold text-white">
                  Privacy Policy
                </WebLink>
                <WebLink href={PUBLIC_LINKS.terms} className="mb-3 rounded-full border border-white/50 px-6 py-3 text-base font-semibold text-white">
                  Terms of Service
                </WebLink>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View className="w-full max-w-5xl self-center px-5 py-14">
        <Heading level={2} className="text-3xl font-bold tracking-tight text-text">
          What FitNerve does
        </Heading>
        <Paragraph className="mt-2 max-w-3xl">
          FitNerve brings your training, progress and coaching together in one place. Members use it to plan and complete workouts, keep an eye on
          their activity and measurements, and stay in touch with their coach. Coaches use it to manage appointments, assign workouts and chat with
          the people they train.
        </Paragraph>

        <View className="mt-6 flex-row flex-wrap" style={{ marginHorizontal: -8 }}>
          {FEATURES.map((feature) => (
            <View key={feature.title} style={{ width: isWide ? "33.333%" : "100%", padding: 8 }}>
              <View className="h-full rounded-[26px] bg-white p-5 shadow-soft shadow-slate-900/5">
                <View className="mb-3 h-11 w-11 items-center justify-center rounded-[16px] bg-primary/10">
                  <MaterialCommunityIcons name={feature.icon} size={22} color="#2563EB" />
                </View>
                <Heading level={3} className="mb-1 text-lg font-bold text-text">
                  {feature.title}
                </Heading>
                <Text className="text-sm leading-6 text-slate-600">{feature.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className="bg-white">
        <View className={`w-full max-w-5xl self-center px-5 py-14 ${isWide ? "flex-row" : ""}`}>
          <View className={isWide ? "mr-10 w-1/2" : ""}>
            <View className="mb-3 flex-row items-center">
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-[14px] bg-emerald-50">
                <MaterialCommunityIcons name="calendar-sync-outline" size={20} color="#059669" />
              </View>
              <Heading level={2} className="flex-1 text-3xl font-bold tracking-tight text-text">
                Google Calendar integration
              </Heading>
            </View>
            <Paragraph>
              Connecting Google Calendar is optional. If you choose to connect it, FitNerve shows your upcoming Google Calendar events alongside your
              FitNerve appointments and scheduled workouts so you can plan training around the rest of your day.
            </Paragraph>
          </View>
          <View className={`rounded-[26px] border border-border bg-background p-5 ${isWide ? "flex-1" : "mt-4"}`}>
            <Text className="mb-3 text-xs font-semibold uppercase tracking-[1.1px] text-muted">How it works</Text>
            <BulletList
              items={[
                "You start the connection yourself from the Appointments or Calendar screen and sign in with Google.",
                "FitNerve asks only for read-only access to your calendar (the calendar.readonly permission). It never creates, edits or deletes events.",
                "FitNerve reads upcoming events from your primary calendar to display them in your agenda. Events are not shared with other users.",
                "You can disconnect at any time from inside FitNerve, or remove FitNerve's access from your Google Account. Disconnecting deletes the stored connection."
              ]}
            />
            <Text className="text-sm leading-6 text-slate-600">
              Full details are in the{" "}
              <WebLink href={PUBLIC_LINKS.privacy} className="text-sm font-semibold text-primary">
                Privacy Policy
              </WebLink>
              .
            </Text>
          </View>
        </View>
      </View>

      <View className="w-full max-w-5xl self-center px-5 py-14">
        <View className={`rounded-[32px] bg-panel p-8 ${isWide ? "flex-row items-center" : ""}`}>
          <View className="flex-1">
            <Heading level={2} className="text-2xl font-bold tracking-tight text-white">
              Get started with FitNerve
            </Heading>
            <Text className="mt-2 text-base leading-7 text-slate-300">
              FitNerve is available as an Android app and on the web. Creating an account requires only a name, email address, phone number and
              password. General questions? Email{" "}
              <WebLink href={`mailto:${OFFICIAL_EMAIL}`} className="text-base font-semibold text-accent">
                {OFFICIAL_EMAIL}
              </WebLink>
              .
            </Text>
          </View>
          <View className={isWide ? "ml-8" : "mt-6"}>
            <WebLink href={APP_PATH} className="rounded-full bg-white px-6 py-3 text-center text-base font-semibold text-slate-900">
              Open the FitNerve app
            </WebLink>
          </View>
        </View>
      </View>
    </PublicLayout>
  );
}

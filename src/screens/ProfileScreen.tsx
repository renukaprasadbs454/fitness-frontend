import { ScrollView, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import { ProfileCard } from "@/components/ProfileCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { RootStackParamList } from "@/types/navigation";
import { useAppStore } from "@/store/appStore";

const achievements = ["30-day consistency streak", "4kg weight loss", "12 completed coach sessions"];
const settings = ["Notifications", "Privacy", "Payment Methods", "Help Center"];

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const logout = useAppStore((state) => state.logout);
  const profile = useAppStore((state) => state.profile);
  const [isSigningOut, setIsSigningOut] = useState(false);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-6 text-3xl font-bold tracking-tight text-text">Profile</Text>
      <ProfileCard
        name={profile.name}
        goal={profile.goalSummary}
        weight={profile.weight}
        height={profile.height}
        profileImageUri={profile.profileImageUri}
        onEdit={() => navigation.navigate("EditProfile")}
      />

      <SectionHeader title="Progress Statistics" />
      <View className="mb-3 flex-row">
        <View className="mr-3 flex-1 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-muted">Sessions</Text>
          <Text className="mt-2 text-2xl font-bold text-text">128</Text>
        </View>
        <View className="flex-1 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-xs font-semibold uppercase tracking-[1.1px] text-muted">Badges</Text>
          <Text className="mt-2 text-2xl font-bold text-text">12</Text>
        </View>
      </View>

      <SectionHeader title="Achievements" />
      {achievements.map((item) => (
        <View key={item} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-sm font-medium text-slate-700">{item}</Text>
        </View>
      ))}

      <SectionHeader title="Settings" />
      {settings.map((item) => (
        <View key={item} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
          <Text className="text-sm text-slate-700">{item}</Text>
        </View>
      ))}

      <PrimaryButton
        title="Logout"
        loading={isSigningOut}
        onPress={async () => {
          setIsSigningOut(true);

          try {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: "Login" }]
            });
          } finally {
            setIsSigningOut(false);
          }
        }}
      />
    </ScrollView>
  );
}

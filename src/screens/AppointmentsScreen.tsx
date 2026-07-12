import { ScrollView, Text, View } from "react-native";
import appointments from "@/mocks/appointments.json";
import { AppointmentCard } from "@/components/AppointmentCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";

export function AppointmentsScreen() {
  const upcoming = appointments.filter((item) => item.status === "Upcoming");
  const past = appointments.filter((item) => item.status !== "Upcoming");

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Appointments</Text>
      <Text className="mb-6 text-sm leading-6 text-muted">A modern coaching schedule view with upcoming sessions, coach context, and strong visual hierarchy.</Text>
      <View className="mb-6 rounded-[32px] bg-white p-5 shadow-card shadow-slate-900/5">
        <Text className="mb-4 text-lg font-bold text-text">June Schedule</Text>
        <View className="mb-4 flex-row justify-between">
          {["M", "T", "W", "T", "F", "S", "S"].map((day) => (
            <Text key={day} className="w-[13%] text-center text-xs font-semibold uppercase tracking-[1px] text-slate-400">{day}</Text>
          ))}
        </View>
        <View className="flex-row flex-wrap justify-between">
          {["10", "11", "12", "13", "14", "15", "16"].map((day, index) => (
            <View key={day} className={`mb-3 h-12 w-[13%] items-center justify-center rounded-2xl ${index === 2 ? "bg-primary" : "bg-slate-100"}`}>
              <Text className={`font-semibold ${index === 2 ? "text-white" : "text-slate-700"}`}>{day}</Text>
            </View>
          ))}
        </View>
      </View>

      <SectionHeader title="Upcoming Sessions" />
      {upcoming.map((item) => (
        <AppointmentCard key={item.id} title={item.title} coach={item.coach} date={item.date} status={item.status} />
      ))}

      <SectionHeader title="Past Sessions" />
      {past.map((item) => (
        <AppointmentCard key={item.id} title={item.title} coach={item.coach} date={item.date} status={item.status} />
      ))}

      <View className="my-4 rounded-[30px] bg-white p-5 shadow-soft shadow-slate-900/5">
        <Text className="text-lg font-bold text-text">Coach Information</Text>
        <Text className="mt-2 text-sm leading-6 text-muted">Rahul Sharma is available for strength, fat loss, and nutrition coaching. Response time: under 10 minutes.</Text>
      </View>
      <PrimaryButton title="Book Session" />
    </ScrollView>
  );
}

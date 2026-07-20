import { useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionHeader } from "@/components/SectionHeader";
import { appointmentService } from "@/services/appointment.service";
import { useNavigation } from "@react-navigation/native";

const coaches = ["Rahul Sharma", "Priya Kapoor", "Alex Morgan"];
const sessionTypes = ["Strength Training", "Fat Loss", "Nutrition Consultation"];
const durations = [30, 45, 60];

export function BookingScreen() {
  const navigation = useNavigation();
  const [coach, setCoach] = useState(coaches[0]);
  const [sessionType, setSessionType] = useState(sessionTypes[0]);
  const [dateOffset, setDateOffset] = useState(0); // 0=today,1=tomorrow
  const [timeSlot, setTimeSlot] = useState("09:00 AM");
  const [duration, setDuration] = useState(durations[0]);
  const [loading, setLoading] = useState(false);

  const date = new Date();
  date.setDate(date.getDate() + dateOffset);
  const dateLabel = date.toDateString();

  const timeSlots = ["09:00 AM", "10:30 AM", "12:00 PM", "02:00 PM", "04:00 PM"];

  async function handleConfirm() {
    setLoading(true);
    try {
      await appointmentService.createAppointment({
        coach,
        sessionType,
        date: date.toISOString(),
        time: timeSlot,
        duration,
        status: "Booked"
      });

      // Return to appointments
      // navigate back to main tabs then to Appointments
      navigation.navigate?.("MainTabs" as never, {} as never);
      navigation.navigate?.("Appointments" as never);
    } catch (err) {
      // noop
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-32 pt-5">
      <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Book Session</Text>
      <Text className="mb-6 text-sm leading-6 text-muted">Quickly schedule a session with your coach.</Text>

      <SectionHeader title="Coach" />
      <View className="mb-4 rounded-[20px] bg-white p-4">
        {coaches.map((c) => (
          <Pressable key={c} onPress={() => setCoach(c)} className={`mb-2 rounded-lg p-3 ${coach === c ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${coach === c ? "text-white" : "text-slate-800"}`}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Session Type" />
      <View className="mb-4 rounded-[20px] bg-white p-4">
        {sessionTypes.map((s) => (
          <Pressable key={s} onPress={() => setSessionType(s)} className={`mb-2 rounded-lg p-3 ${sessionType === s ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${sessionType === s ? "text-white" : "text-slate-800"}`}>{s}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Date" />
      <View className="mb-4 rounded-[20px] bg-white p-4 flex-row">
        <Pressable onPress={() => setDateOffset(0)} className={`mr-3 rounded-lg p-3 ${dateOffset === 0 ? "bg-primary" : "bg-slate-100"}`}>
          <Text className={`${dateOffset === 0 ? "text-white" : "text-slate-800"}`}>Today</Text>
          <Text className="text-xs text-slate-600">{new Date().toDateString()}</Text>
        </Pressable>
        <Pressable onPress={() => setDateOffset(1)} className={`rounded-lg p-3 ${dateOffset === 1 ? "bg-primary" : "bg-slate-100"}`}>
          <Text className={`${dateOffset === 1 ? "text-white" : "text-slate-800"}`}>Tomorrow</Text>
          <Text className="text-xs text-slate-600">{new Date(Date.now() + 86400000).toDateString()}</Text>
        </Pressable>
      </View>

      <SectionHeader title="Time" />
      <View className="mb-4 rounded-[20px] bg-white p-4">
        {timeSlots.map((t) => (
          <Pressable key={t} onPress={() => setTimeSlot(t)} className={`mb-2 rounded-lg p-3 ${timeSlot === t ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${timeSlot === t ? "text-white" : "text-slate-800"}`}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Duration" />
      <View className="mb-6 rounded-[20px] bg-white p-4 flex-row">
        {durations.map((d) => (
          <Pressable key={d} onPress={() => setDuration(d)} className={`mr-3 rounded-lg p-3 ${duration === d ? "bg-primary" : "bg-slate-100"}`}>
            <Text className={`${duration === d ? "text-white" : "text-slate-800"}`}>{d} mins</Text>
          </Pressable>
        ))}
      </View>

      <PrimaryButton title="Confirm Booking" onPress={handleConfirm} loading={loading} />
    </ScrollView>
  );
}

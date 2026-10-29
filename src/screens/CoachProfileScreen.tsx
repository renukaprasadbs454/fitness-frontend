import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { AvailabilityManager } from "@/components/AvailabilityManager";
import { getMyCoachProfile, updateMyCoachProfile } from "@/services/coach.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { RootStackParamList } from "@/types/navigation";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type Nav = NativeStackNavigationProp<RootStackParamList, "CoachProfile">;

export function CoachProfileScreen() {
  const navigation = useNavigation<Nav>();
  const [isLoading, setIsLoading] = useState(true);
  const [coachId, setCoachId] = useState<string>();
  const [bio, setBio] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [isAcceptingClients, setIsAcceptingClients] = useState(true);
  const [bookingMessage, setBookingMessage] = useState("");
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [specialtyDraft, setSpecialtyDraft] = useState("");
  const [formError, setFormError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;

      getMyCoachProfile()
        .then((coach) => {
          if (!isCurrent) return;
          setCoachId(coach.id);
          setBio(coach.bio ?? "");
          setExperienceYears(coach.experienceYears != null ? String(coach.experienceYears) : "");
          setIsAcceptingClients(coach.isAcceptingClients);
          setBookingMessage(coach.bookingMessage ?? "");
          setSpecialties(coach.specialties ?? []);
        })
        .catch((error) => setFormError(getAuthErrorMessage(error, "Unable to load your coach profile.")))
        .finally(() => isCurrent && setIsLoading(false));

      return () => {
        isCurrent = false;
      };
    }, [])
  );

  const addSpecialty = () => {
    const trimmed = specialtyDraft.trim();

    if (!trimmed || specialties.includes(trimmed)) {
      setSpecialtyDraft("");
      return;
    }

    setSpecialties((current) => [...current, trimmed]);
    setSpecialtyDraft("");
  };

  const removeSpecialty = (specialty: string) => {
    setSpecialties((current) => current.filter((item) => item !== specialty));
  };

  const handleSave = async () => {
    setFormError(undefined);
    setIsSaving(true);

    try {
      await updateMyCoachProfile({
        bio: bio.trim(),
        specialties,
        experienceYears: experienceYears.trim() ? Number(experienceYears) : undefined,
        isAcceptingClients,
        bookingMessage: bookingMessage.trim() || null
      });
      navigation.goBack();
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Unable to save your coach profile."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Coach Profile</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">
          This is what clients see when they browse coaches — keep your bio and specialties current.
        </Text>

        {isLoading ? (
          <ActivityIndicator color="#2563EB" />
        ) : (
          <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
            <InputField
              label="Bio"
              placeholder="Tell clients about your coaching style"
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={{ minHeight: 96 }}
            />
            <InputField
              label="Years of Experience"
              placeholder="e.g. 5"
              value={experienceYears}
              onChangeText={setExperienceYears}
              keyboardType="numeric"
            />

            <Text className="mb-3 mt-2 text-[22px] font-bold tracking-tight text-slate-950">Specialties</Text>
            <View className="mb-4 flex-row flex-wrap">
              {specialties.map((specialty) => (
                <Pressable
                  key={specialty}
                  onPress={() => removeSpecialty(specialty)}
                  className="mb-3 mr-3 flex-row items-center rounded-full border border-primary bg-primary px-4 py-3"
                >
                  <Text className="mr-2 text-sm font-semibold text-white">{specialty}</Text>
                  <MaterialCommunityIcons name="close" size={14} color="#FFFFFF" />
                </Pressable>
              ))}
              {specialties.length === 0 ? (
                <Text className="mb-3 text-sm text-muted">No specialties added yet.</Text>
              ) : null}
            </View>
            <InputField
              label="Add a Specialty"
              placeholder="e.g. Strength Training"
              value={specialtyDraft}
              onChangeText={setSpecialtyDraft}
              onSubmitEditing={addSpecialty}
              returnKeyType="done"
              rightAdornment={
                <Pressable onPress={addSpecialty} hitSlop={8}>
                  <MaterialCommunityIcons name="plus-circle" size={24} color="#2563EB" />
                </Pressable>
              }
            />

            <InputField
              label="Message sent when a client books"
              placeholder="Welcome! I'm your coach. Feel free to message me here whenever you need guidance."
              value={bookingMessage}
              onChangeText={setBookingMessage}
              multiline
              numberOfLines={3}
              maxLength={500}
              textAlignVertical="top"
              style={{ minHeight: 72 }}
            />
            <Text className="-mt-2 mb-3 px-1 text-xs text-muted">
              Clients get this in Chats right after they book a session with you. Leave empty to send the standard welcome shown above (sent once per client).
            </Text>

            <View className="mb-2 mt-2 flex-row items-center justify-between rounded-[24px] border border-border bg-white px-5 py-4">
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-text">Accepting New Clients</Text>
                <Text className="mt-1 text-sm text-muted">Shown on your public coach listing.</Text>
              </View>
              <Switch value={isAcceptingClients} onValueChange={setIsAcceptingClients} />
            </View>

            {formError ? <Text className="mb-2 mt-4 px-2 text-sm text-orange-500">{formError}</Text> : null}
            <View className="mt-4">
              <PrimaryButton title="Save Changes" onPress={handleSave} loading={isSaving} />
            </View>
          </View>
        )}

        {coachId ? <AvailabilityManager coachId={coachId} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

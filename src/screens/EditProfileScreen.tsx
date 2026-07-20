import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ProfileImagePicker } from "@/components/ProfileImagePicker";
import { FITNESS_GOAL_OPTIONS, GENDER_OPTIONS } from "@/constants/profile";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";
import { pickImageFromLibrary } from "@/utils/imagePicker";

type Nav = NativeStackNavigationProp<RootStackParamList, "EditProfile">;

function formatMeasurement(value: string, suffix: "kg" | "cm") {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  return trimmed.toLowerCase().endsWith(suffix) ? trimmed : `${trimmed}${suffix}`;
}

export function EditProfileScreen() {
  const navigation = useNavigation<Nav>();
  const profile = useAppStore((state) => state.profile);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const updateProfileImage = useAppStore((state) => state.updateProfileImage);
  const [age, setAge] = useState(profile.age);
  const [weight, setWeight] = useState(profile.weight.replace(/kg$/i, ""));
  const [height, setHeight] = useState(profile.height.replace(/cm$/i, ""));
  const [gender, setGender] = useState(profile.gender);
  const [profileImageUri, setProfileImageUri] = useState<string | undefined>(profile.profileImageUri);
  const [fitnessGoals, setFitnessGoals] = useState<string[]>(profile.fitnessGoals);
  const [errors, setErrors] = useState<{ age?: string; weight?: string; height?: string }>({});

  const selectedGoals = useMemo(() => new Set(fitnessGoals), [fitnessGoals]);

  const toggleGoal = (goal: string) => {
    setFitnessGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal]
    );
  };

  const handlePickProfileImage = async () => {
    const uri = await pickImageFromLibrary();

    if (!uri) {
      return;
    }

    setProfileImageUri(uri);
    updateProfileImage(uri);
  };

  const handleSaveChanges = () => {
    const nextErrors: { age?: string; weight?: string; height?: string } = {};

    if (!age.trim()) {
      nextErrors.age = "Age is required.";
    }

    if (!weight.trim()) {
      nextErrors.weight = "Weight is required.";
    }

    if (!height.trim()) {
      nextErrors.height = "Height is required.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    updateProfile({
      age: age.trim(),
      weight: formatMeasurement(weight, "kg"),
      height: formatMeasurement(height, "cm"),
      gender,
      fitnessGoals,
      profileImageUri
    });
    navigation.goBack();
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Edit Profile</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Update your physical stats and training goals while keeping the rest of your profile flow unchanged.</Text>

        <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <View className="mb-6 items-center">
            <ProfileImagePicker uri={profileImageUri} onPress={handlePickProfileImage} />
          </View>
          <InputField
            label="Age"
            placeholder="Enter your age"
            value={age}
            onChangeText={(text) => {
              setAge(text);
              if (errors.age) {
                setErrors((current) => ({ ...current, age: undefined }));
              }
            }}
            keyboardType="numeric"
            errorMessage={errors.age}
          />
          <InputField
            label="Weight"
            placeholder="Enter your weight"
            value={weight}
            onChangeText={(text) => {
              setWeight(text);
              if (errors.weight) {
                setErrors((current) => ({ ...current, weight: undefined }));
              }
            }}
            keyboardType="numeric"
            errorMessage={errors.weight}
          />
          <InputField
            label="Height"
            placeholder="Enter your height"
            value={height}
            onChangeText={(text) => {
              setHeight(text);
              if (errors.height) {
                setErrors((current) => ({ ...current, height: undefined }));
              }
            }}
            keyboardType="numeric"
            errorMessage={errors.height}
          />

          <Text className="mb-4 mt-2 text-[22px] font-bold tracking-tight text-slate-950">Gender</Text>
          <View className="mb-4 flex-row flex-wrap">
            {GENDER_OPTIONS.map((option) => (
              <GoalChip
                key={option}
                label={option}
                selected={gender === option}
                onPress={() => setGender(option)}
              />
            ))}
          </View>

          <Text className="mb-4 mt-2 text-[22px] font-bold tracking-tight text-slate-950">Fitness Goals</Text>
          <View className="mb-4 flex-row flex-wrap">
            {FITNESS_GOAL_OPTIONS.map((goal) => (
              <GoalChip
                key={goal}
                label={goal}
                selected={selectedGoals.has(goal)}
                onPress={() => toggleGoal(goal)}
              />
            ))}
          </View>

          <PrimaryButton title="Save Changes" onPress={handleSaveChanges} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

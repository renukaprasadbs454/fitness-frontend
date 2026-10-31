import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/BackButton";
import { GoalChip } from "@/components/GoalChip";
import { InputField } from "@/components/InputField";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ProfileImagePicker } from "@/components/ProfileImagePicker";
import { FITNESS_GOAL_OPTIONS, GENDER_OPTIONS, toLegacyFitnessGoal } from "@/constants/profile";
import { useAppStore } from "@/store/appStore";
import { RootStackParamList } from "@/types/navigation";
import { pickImage, type PickedImage } from "@/utils/imagePicker";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";
import { deleteProfileImage, uploadFile } from "@/services/media.service";
import { updateMe } from "@/services/user.service";
import { resolveMediaUrl } from "@/services/apiClient";
import { getAuthErrorMessage } from "@/services/auth.service";
import { confirmAction } from "@/utils/alerts";

type Nav = NativeStackNavigationProp<RootStackParamList, "EditProfile">;

const GENDER_TO_ENUM: Record<(typeof GENDER_OPTIONS)[number], "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY"> = {
  Male: "MALE",
  Female: "FEMALE",
  Other: "OTHER",
  "Prefer not to say": "PREFER_NOT_TO_SAY"
};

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
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [age, setAge] = useState(profile.age);
  const [weight, setWeight] = useState(profile.weight.replace(/kg$/i, ""));
  const [height, setHeight] = useState(profile.height.replace(/cm$/i, ""));
  const [gender, setGender] = useState(profile.gender);
  const [profileImageUri, setProfileImageUri] = useState<string | undefined>(profile.profileImageUri);
  // The newly picked photo, uploaded on Save; profileImageUri is what the preview shows.
  const [pickedImage, setPickedImage] = useState<PickedImage>();
  const [fitnessGoals, setFitnessGoals] = useState<string[]>(profile.fitnessGoals);
  const [errors, setErrors] = useState<{ name?: string; username?: string; age?: string; weight?: string; height?: string }>({});
  const [formError, setFormError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [isRemovingImage, setIsRemovingImage] = useState(false);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  const selectedGoals = useMemo(() => new Set(fitnessGoals), [fitnessGoals]);

  const toggleGoal = (goal: string) => {
    setFitnessGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal]
    );
  };

  const handlePickProfileImage = async () => {
    let image: PickedImage | null;
    try {
      image = await pickImage();
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Couldn't open your photos. Please try again."));
      return;
    }

    if (!image) {
      return;
    }

    setPickedImage(image);
    setProfileImageUri(image.uri);
  };

  const handleRemoveProfileImage = () => {
    confirmAction(
      "Remove profile picture",
      "Are you sure you want to remove your current profile picture?",
      async () => {
        setFormError(undefined);

        // A picked-but-unsaved image has nothing on the server to delete.
        if (!profile.profileImageUri) {
          setProfileImageUri(undefined);
          return;
        }

        setIsRemovingImage(true);

        try {
          await deleteProfileImage();
          updateProfileImage(undefined);
          setProfileImageUri(undefined);
        } catch (error) {
          setFormError(getAuthErrorMessage(error, "Unable to remove your profile picture. Please try again."));
        } finally {
          setIsRemovingImage(false);
        }
      },
      "Remove"
    );
  };

  const handleSaveChanges = async () => {
    const nextErrors: { name?: string; username?: string; age?: string; weight?: string; height?: string } = {};

    if (!name.trim()) {
      nextErrors.name = "Name is required.";
    }

    const trimmedUsername = username.trim().toLowerCase();
    if (!trimmedUsername) {
      nextErrors.username = "Username is required.";
    } else if (trimmedUsername.length < 3) {
      nextErrors.username = "Username must be at least 3 characters.";
    } else if (!/^[a-z0-9_.]+$/.test(trimmedUsername)) {
      nextErrors.username = "Only lowercase letters, numbers, periods and underscores.";
    }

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
    setFormError(undefined);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      let uploadedImageUrl: string | undefined;

      if (pickedImage && profileImageUri === pickedImage.uri) {
        const media = await uploadFile(pickedImage, "PROFILE_IMAGE");
        uploadedImageUrl = resolveMediaUrl(media.url);
      }

      await updateMe({
        fullName: name.trim(),
        username: trimmedUsername !== profile.username ? trimmedUsername : undefined,
        age: Number(age),
        weightKg: Number(weight),
        heightCm: Number(height),
        gender: GENDER_TO_ENUM[gender as (typeof GENDER_OPTIONS)[number]] ?? "PREFER_NOT_TO_SAY",
        fitnessGoals,
        goal: toLegacyFitnessGoal(fitnessGoals)
      });

      if (uploadedImageUrl) {
        updateProfileImage(uploadedImageUrl);
      }

      await updateProfile({
        name: name.trim(),
        username: trimmedUsername,
        age: age.trim(),
        weight: formatMeasurement(weight, "kg"),
        height: formatMeasurement(height, "cm"),
        gender,
        fitnessGoals,
        profileImageUri: uploadedImageUrl ?? profileImageUri
      });

      navigation.goBack();
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Unable to save your profile. That username may already be taken."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Edit Profile</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Update your physical stats and training goals while keeping the rest of your profile flow unchanged.</Text>

        <View className="rounded-[32px] bg-white p-5 shadow-soft shadow-slate-900/5">
          <View className="mb-6 items-center">
            <ProfileImagePicker uri={profileImageUri} onPress={() => profileImageUri ? setIsImagePreviewOpen(true) : handlePickProfileImage()} onRemove={handleRemoveProfileImage} />
            {pickedImage && profileImageUri === pickedImage.uri ? (
              <Text className="mt-3 text-center text-xs text-muted">New photo selected. Tap Save Changes to upload it.</Text>
            ) : null}
          </View>
          <InputField
            label="Name"
            placeholder="Enter your name"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (errors.name) {
                setErrors((current) => ({ ...current, name: undefined }));
              }
            }}
            autoCapitalize="words"
            errorMessage={errors.name}
          />
          <InputField
            label="Username"
            placeholder="username"
            value={username}
            onChangeText={(text) => {
              setUsername(text.toLowerCase().replace(/[^a-z0-9_.]/g, ""));
              if (errors.username) {
                setErrors((current) => ({ ...current, username: undefined }));
              }
            }}
            autoCapitalize="none"
            autoCorrect={false}
            errorMessage={errors.username}
          />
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

          {formError ? <Text className="mb-4 px-2 text-sm text-orange-500">{formError}</Text> : null}
          <PrimaryButton title="Save Changes" onPress={handleSaveChanges} loading={isSaving} disabled={isRemovingImage} />
        </View>
      </ScrollView>
      <Modal visible={isImagePreviewOpen && Boolean(profileImageUri)} transparent animationType="fade" onRequestClose={() => setIsImagePreviewOpen(false)}>
        <Pressable onPress={() => setIsImagePreviewOpen(false)} className="flex-1 items-center justify-center bg-black/90 px-5">
          {profileImageUri ? <Image source={{ uri: profileImageUri }} contentFit="contain" style={{ width: "100%", height: "80%" }} /> : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

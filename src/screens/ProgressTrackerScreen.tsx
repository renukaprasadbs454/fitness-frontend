import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import { ChartCard } from "@/components/ChartCard";
import { SectionHeader } from "@/components/SectionHeader";
import { TransformationPhotoCard } from "@/components/TransformationPhotoCard";
import { colors } from "@/theme/colors";
import { BackButton } from "@/components/BackButton";
import { RootStackParamList } from "@/types/navigation";
import { pickImage } from "@/utils/imagePicker";
import {
  getProgressPhotoSessions,
  getProgressReport,
  freezeProgressPhotoSet,
  uploadProgressPhoto,
  type PhotoAngle,
  type ProgressPhotoSession,
  type ProgressReport
} from "@/services/progress.service";
import { deleteMedia } from "@/services/media.service";
import { getAuthErrorMessage } from "@/services/auth.service";
import { confirmAction, notify } from "@/utils/alerts";
import { WEB_CONTAINED_2XL } from "@/utils/responsive";

type UiAngle = "front" | "back" | "left" | "right";
type Nav = NativeStackNavigationProp<RootStackParamList, "ProgressTracker">;

const ANGLE_TO_API: Record<UiAngle, PhotoAngle> = { front: "FRONT", back: "BACK", left: "LEFT", right: "RIGHT" };
const API_TO_UI_ANGLE: Record<PhotoAngle, UiAngle> = { FRONT: "front", BACK: "back", LEFT: "left", RIGHT: "right" };

export function ProgressTrackerScreen() {
  const navigation = useNavigation<Nav>();

  const [report, setReport] = useState<ProgressReport>();
  const [sessions, setSessions] = useState<ProgressPhotoSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>();
  const [isSetFrozen, setIsSetFrozen] = useState(false);
  const [isCreatingNewSet, setIsCreatingNewSet] = useState(false);
  const [uploadingAngle, setUploadingAngle] = useState<UiAngle>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  const loadReport = useCallback(async () => {
    try {
      const data = await getProgressReport({ range: "weekly" });
      setReport(data);
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to load progress data."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const data = await getProgressPhotoSessions();
      setSessions(data);
      return true;
    } catch {
      // Photo history is a bonus view; failing to load it shouldn't block the rest of the screen.
      return false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReport();
      loadSessions();
    }, [loadReport, loadSessions])
  );

  useEffect(() => {
    const latest = sessions[0];
    const isInsideSetWindow = latest && Date.now() - new Date(latest.createdAt).getTime() < 24 * 60 * 60 * 1000;
    if (!latest || !isInsideSetWindow) {
      setActiveSessionId(undefined);
      setIsSetFrozen(false);
    } else if (latest.frozen) {
      setActiveSessionId(undefined);
      setIsSetFrozen(true);
    } else {
      setActiveSessionId(latest.sessionId);
      setIsSetFrozen(false);
    }
  }, [sessions]);

  const activeSession = sessions.find((s) => s.sessionId === activeSessionId);
  const latestSession = sessions[0];
  const displayedSession = activeSession ?? (isCreatingNewSet ? undefined : latestSession);
  const sessionUnlockAt = latestSession ? new Date(latestSession.createdAt).getTime() + 24 * 60 * 60 * 1000 : 0;
  const remainingMs = Math.max(0, sessionUnlockAt - Date.now());
  const isWithinSetWindow = remainingMs > 0;
  const isFrozenWindow = isSetFrozen || Boolean(isWithinSetWindow && latestSession?.frozen);
  const activePhotosByAngle: Partial<Record<UiAngle, string>> = {};
  // Each angle has one current photo per set; backend replacement deletes the old row.
  [...(displayedSession?.photos ?? [])]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .forEach((p) => {
      activePhotosByAngle[API_TO_UI_ANGLE[p.angle]] = p.url;
    });

  const handlePickPhoto = async (angle: UiAngle) => {
    if (!activeSessionId && !isCreatingNewSet) {
      if (!isFrozenWindow) {
        notify("Start a new photo set", "Tap + Add New before uploading photos for your next progress update.");
        return;
      }
      const hours = Math.floor(remainingMs / (60 * 60 * 1000));
      const minutes = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
      notify("Please wait before starting a new set", `You can start the next set in ${hours}h ${minutes}m. One set is allowed every 24 hours so your progress comparisons stay meaningful.`);
      return;
    }
    if (isFrozenWindow && !activeSessionId) {
      const hours = Math.floor(remainingMs / (60 * 60 * 1000));
      const minutes = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
      notify("Please wait before starting a new set", `You can start the next set in ${hours}h ${minutes}m. One set is allowed every 24 hours so your progress comparisons stay meaningful.`);
      return;
    }

    let image: Awaited<ReturnType<typeof pickImage>>;
    try {
      image = await pickImage();
    } catch (err) {
      notify("Couldn't open your photos", getAuthErrorMessage(err, "Please try again."));
      return;
    }

    if (!image) {
      return;
    }

    setUploadingAngle(angle);

    try {
      const savedPhoto = await uploadProgressPhoto(image, ANGLE_TO_API[angle], activeSessionId);
      if (savedPhoto.sessionId) setActiveSessionId(savedPhoto.sessionId);
      await loadSessions();
    } catch (err) {
      // An alert, not the error line at the top of the screen, which is out of view down here.
      notify("Photo not uploaded", getAuthErrorMessage(err, "Unable to upload the photo. Please try again."));
    } finally {
      setUploadingAngle(undefined);
    }
  };

  const handleStartNewSet = () => {
    if (activeSessionId) {
      setIsCreatingNewSet(true);
      return;
    }
    if (isFrozenWindow) {
      const hours = Math.floor(remainingMs / (60 * 60 * 1000));
      const minutes = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
      notify("Please wait before starting a new set", `You can start the next set in ${hours}h ${minutes}m. One set is allowed every 24 hours so your progress comparisons stay meaningful.`);
      return;
    }
    setIsCreatingNewSet(true);
  };

  const handleSaveActiveSet = async () => {
    if (!activeSessionId || !activeSession || Object.keys(activePhotosByAngle).length === 0) {
      notify("No photos to save", "Add at least one transformation photo before saving this set.");
      return;
    }
    try {
      await freezeProgressPhotoSet(activeSessionId);
      const refreshed = await getProgressPhotoSessions();
      setSessions(refreshed);
      setActiveSessionId(undefined);
      setIsSetFrozen(true);
      setIsCreatingNewSet(false);
    } catch (err) {
      notify("Couldn't save this set", getAuthErrorMessage(err, "Check your connection and try again."));
      return;
    }
    notify("Set saved", "Your photos are saved and this set is now frozen. You can start a new set after the 24-hour waiting period.");
  };

  const handleDeleteActiveSet = () => {
    if (!activeSession) return;

    confirmAction(
      "Reset this photo set?",
      "This removes the photos from the current set. The 24-hour waiting period for your next set will still apply.",
      async () => {
        try {
          await Promise.all(activeSession.photos.map((photo) => deleteMedia(photo.id)));
          await loadSessions();
          setActiveSessionId(undefined);
          setIsSetFrozen(true);
          setIsCreatingNewSet(false);
        } catch (err) {
          notify("Unable to delete", getAuthErrorMessage(err, "Something went wrong. Try again."));
        }
      },
      "Reset"
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <BackButton />
      <ScrollView className={`flex-1 bg-background ${WEB_CONTAINED_2XL}`} contentContainerClassName="px-5 pb-10 pt-2">
        <Text className="mb-1 text-3xl font-bold tracking-tight text-text">Progress Tracker</Text>
        <Text className="mb-6 text-sm leading-6 text-muted">Track your weight, BMI, and transformation over time.</Text>

        {isLoading ? <ActivityIndicator color="#2563EB" /> : null}

        {error ? <Text className="mb-4 px-2 text-sm text-orange-500">{error}</Text> : null}

        <Pressable
          onPress={() => navigation.navigate("BMICalculator")}
          className="mb-6 flex-row items-center rounded-[26px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5"
        >
          <View className="mr-4 h-12 w-12 items-center justify-center rounded-[18px] bg-sky-50">
            <MaterialCommunityIcons name="scale-bathroom" size={22} color={colors.primary} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold text-text">Keep your progress current</Text>
            <Text className="mt-1 text-sm leading-5 text-muted">
              Weight and BMI here come from your BMI Calculator entries. Log a new one to refresh this page.
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>

        {report ? (
          <>
            <ChartCard
              title="Weight Trend Chart"
              points={report.weightTrend}
              color={colors.primary}
              unit="kg"
              startLabel={new Date(report.since).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              endLabel="Today"
            />
            <ChartCard
              title="BMI Trend Chart"
              points={report.bmiTrend}
              color={colors.success}
              startLabel={new Date(report.since).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              endLabel="Today"
            />

            <SectionHeader title="Progress Timeline" subtitle="Visible momentum over time" />
            {report.timeline.length > 0 ? (
              report.timeline.map((item, index) => (
                <View key={`${item}-${index}`} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
                  <Text className="text-sm text-slate-700">{item}</Text>
                </View>
              ))
            ) : (
              <Text className="mb-3 text-sm text-muted">No activity logged this week yet.</Text>
            )}
          </>
        ) : null}

        <View className="mb-4 mt-2">
          <Text className="text-[22px] font-bold tracking-tight text-slate-950">Transformation Photos</Text>
          <Text className="mt-1 text-sm leading-5 text-muted">Consistent progress capture from every angle</Text>
          <View className="mt-3 flex-row justify-end gap-2">
            <Pressable
              onPress={() => navigation.navigate("TransformationHistory")}
              disabled={sessions.length === 0}
              className={`flex-row items-center rounded-full px-4 py-2.5 ${sessions.length > 0 ? "bg-primary" : "bg-slate-300"}`}
            >
              <MaterialCommunityIcons name="history" size={14} color="#FFFFFF" />
              <Text className="ml-1.5 text-xs font-semibold text-white">View History</Text>
            </Pressable>
            <Pressable onPress={handleStartNewSet} className="flex-row items-center rounded-full bg-emerald-600 px-4 py-2.5">
              <MaterialCommunityIcons name="plus" size={15} color="#FFFFFF" />
              <Text className="ml-1 text-xs font-semibold text-white">Add New</Text>
            </Pressable>
          </View>
        </View>
        <View className="mb-4 flex-row flex-wrap justify-between">
          <TransformationPhotoCard
            title="Front"
            angle="front"
            imageUri={activePhotosByAngle.front}
            isUploading={uploadingAngle === "front"}
            onPress={() => handlePickPhoto("front")}
          />
          <TransformationPhotoCard
            title="Left Side"
            angle="left"
            imageUri={activePhotosByAngle.left}
            isUploading={uploadingAngle === "left"}
            onPress={() => handlePickPhoto("left")}
          />
          <TransformationPhotoCard
            title="Right Side"
            angle="right"
            imageUri={activePhotosByAngle.right}
            isUploading={uploadingAngle === "right"}
            onPress={() => handlePickPhoto("right")}
          />
          <TransformationPhotoCard
            title="Back"
            angle="back"
            imageUri={activePhotosByAngle.back}
            isUploading={uploadingAngle === "back"}
            onPress={() => handlePickPhoto("back")}
          />
        </View>
        {activeSessionId && Object.keys(activePhotosByAngle).length > 0 && !isFrozenWindow ? (
          <View className="mb-6 flex-row flex-wrap gap-3">
            <Pressable onPress={handleSaveActiveSet} className="self-start rounded-full border border-primary bg-white px-5 py-3">
              <Text className="text-sm font-semibold text-primary">Save</Text>
            </Pressable>
            <Pressable
              onPress={handleDeleteActiveSet}
              className="flex-row items-center self-start rounded-full border border-red-200 bg-white px-5 py-3"
            >
              <MaterialCommunityIcons name="trash-can-outline" size={14} color="#DC2626" />
              <Text className="ml-2 text-sm font-semibold text-red-600">Reset</Text>
            </Pressable>
          </View>
        ) : null}

        {report ? (
          <>
            <SectionHeader title="Weekly Analytics" />
            {report.stats.map((item) => (
              <View key={item.label} className="mb-3 rounded-[26px] bg-white p-4 shadow-soft shadow-slate-900/5">
                <Text className="text-sm text-slate-500">{item.label}</Text>
                <Text className="mt-1 text-xl font-semibold text-slate-900">{item.value}</Text>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

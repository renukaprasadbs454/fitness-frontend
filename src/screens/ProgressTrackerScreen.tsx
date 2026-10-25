import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "@/components/Icon";
import * as Crypto from "expo-crypto";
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
  const [activeSessionId, setActiveSessionId] = useState(() => Crypto.randomUUID());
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
    } catch {
      // Photo history is a bonus view; failing to load it shouldn't block the rest of the screen.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReport();
      loadSessions();
    }, [loadReport, loadSessions])
  );

  // Read via a ref (not a dependency) so this effect only reacts to a fresh
  // `sessions` fetch — not to `activeSessionId` changes. Depending on
  // activeSessionId here made "+ Add New Set" self-defeating: setting a new
  // id re-ran this effect immediately, saw the new id wasn't in `sessions`
  // yet (nothing uploaded to it), and snapped straight back to the old
  // incomplete session.
  const activeSessionIdRef = useRef(activeSessionId);
  activeSessionIdRef.current = activeSessionId;

  useEffect(() => {
    // Resume an incomplete set from a previous visit instead of starting an orphaned new one.
    const stillFresh = !sessions.some((s) => s.sessionId === activeSessionIdRef.current);
    if (stillFresh && sessions.length > 0 && sessions[0].photos.length < 4) {
      setActiveSessionId(sessions[0].sessionId);
    }
  }, [sessions]);

  const activeSession = sessions.find((s) => s.sessionId === activeSessionId);
  const activePhotosByAngle: Partial<Record<UiAngle, string>> = {};
  // Sorted oldest-first so a re-upload for the same angle (a duplicate row, since
  // uploads are insert-only) overwrites with the newest photo, not the first one found.
  [...(activeSession?.photos ?? [])]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .forEach((p) => {
      activePhotosByAngle[API_TO_UI_ANGLE[p.angle]] = p.url;
    });

  const handlePickPhoto = async (angle: UiAngle) => {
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
      await uploadProgressPhoto(image, ANGLE_TO_API[angle], activeSessionId);
      await loadSessions();
    } catch (err) {
      // An alert, not the error line at the top of the screen, which is out of view down here.
      notify("Photo not uploaded", getAuthErrorMessage(err, "Unable to upload the photo. Please try again."));
    } finally {
      setUploadingAngle(undefined);
    }
  };

  const handleStartNewSet = () => {
    setActiveSessionId(Crypto.randomUUID());
  };

  const handleDeleteActiveSet = () => {
    if (!activeSession) return;

    confirmAction(
      "Delete this photo set?",
      "This permanently removes the Front, Left, Right, and Back photos in this set. This can't be undone.",
      async () => {
        try {
          await Promise.all(activeSession.photos.map((photo) => deleteMedia(photo.id)));
          await loadSessions();
          setActiveSessionId(Crypto.randomUUID());
        } catch (err) {
          notify("Unable to delete", getAuthErrorMessage(err, "Something went wrong. Try again."));
        }
      },
      "Delete"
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

        <SectionHeader
          title="Transformation Photos"
          subtitle="Consistent progress capture from every angle"
          actionLabel="View History"
          onPressAction={sessions.length > 0 ? () => navigation.navigate("TransformationHistory") : undefined}
        />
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
        {Object.keys(activePhotosByAngle).length > 0 ? (
          <View className="mb-6 flex-row flex-wrap gap-3">
            <Pressable onPress={handleStartNewSet} className="self-start rounded-full border border-primary bg-white px-5 py-3">
              <Text className="text-sm font-semibold text-primary">+ Add New Set</Text>
            </Pressable>
            <Pressable
              onPress={handleDeleteActiveSet}
              className="flex-row items-center self-start rounded-full border border-red-200 bg-white px-5 py-3"
            >
              <MaterialCommunityIcons name="trash-can-outline" size={14} color="#DC2626" />
              <Text className="ml-2 text-sm font-semibold text-red-600">Delete All</Text>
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

import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

export type ExerciseIconConfig = {
  icon: IconName;
  bg: string;
  color: string;
};

const CATEGORY_ICON_MAP: Record<string, ExerciseIconConfig> = {
  YOGA: { icon: "yoga", bg: "#F5F3FF", color: "#7C3AED" },
  CARDIO: { icon: "run-fast", bg: "#FFF7ED", color: "#F97316" },
  STRENGTH: { icon: "weight-lifter", bg: "#F0FDF4", color: "#16A34A" },
  MUSCLE_GAIN: { icon: "arm-flex", bg: "#ECFEFF", color: "#0891B2" },
  WEIGHT_LOSS: { icon: "fire", bg: "#FEF2F2", color: "#EF4444" },
  GENERAL_FITNESS: { icon: "dumbbell", bg: "#EFF6FF", color: "#2563EB" }
};

const DEFAULT_ICON: ExerciseIconConfig = { icon: "dumbbell", bg: "#EFF6FF", color: "#2563EB" };

const MUSCLE_GROUP_OVERRIDES: Array<{ match: RegExp; icon: IconName }> = [
  { match: /core|abs|plank/i, icon: "human" },
  { match: /leg|glute|calf|quad|hamstring/i, icon: "run-fast" },
  { match: /arm|bicep|tricep/i, icon: "arm-flex" },
  { match: /chest|press|bench/i, icon: "weight-lifter" },
  { match: /back|lat|row/i, icon: "arm-flex" },
  { match: /shoulder/i, icon: "arm-flex" },
  { match: /cardio|heart/i, icon: "heart-pulse" },
  { match: /full[\s-]?body/i, icon: "human" }
];

function categoryConfig(category?: string | null): ExerciseIconConfig {
  if (!category) return DEFAULT_ICON;
  const key = category.trim().toUpperCase().replace(/\s+/g, "_");
  return CATEGORY_ICON_MAP[key] ?? DEFAULT_ICON;
}

export function getExerciseIcon(
  exercise: { name: string; muscleGroup?: string | null },
  category?: string | null
): ExerciseIconConfig {
  const base = categoryConfig(category);
  const source = `${exercise.muscleGroup ?? ""} ${exercise.name}`;
  const override = MUSCLE_GROUP_OVERRIDES.find(({ match }) => match.test(source));

  return override ? { ...base, icon: override.icon } : base;
}

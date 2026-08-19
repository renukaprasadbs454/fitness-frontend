import { ImageSourcePropType } from "react-native";

export type WorkoutImageConfig = {
  image: ImageSourcePropType;
  lightBg: string;
  gradientColors: [string, string];
};

const WORKOUT_IMAGE_MAP: Record<string, WorkoutImageConfig> = {
  WEIGHT_LOSS: {
    image: require("../../images/Weight Loss.png"),
    lightBg: "#EFF6FF",
    gradientColors: ["#EFF6FF", "#DBEAFE"],
  },
  "WEIGHT LOSS": {
    image: require("../../images/Weight Loss.png"),
    lightBg: "#EFF6FF",
    gradientColors: ["#EFF6FF", "#DBEAFE"],
  },
  MUSCLE_GAIN: {
    image: require("../../images/Muscle.png"),
    lightBg: "#ECFEFF",
    gradientColors: ["#ECFEFF", "#CFFAFE"],
  },
  "MUSCLE GAIN": {
    image: require("../../images/Muscle.png"),
    lightBg: "#ECFEFF",
    gradientColors: ["#ECFEFF", "#CFFAFE"],
  },
  MUSCLE: {
    image: require("../../images/Muscle.png"),
    lightBg: "#ECFEFF",
    gradientColors: ["#ECFEFF", "#CFFAFE"],
  },
  STRENGTH: {
    image: require("../../images/Strength.png"),
    lightBg: "#F0FDF4",
    gradientColors: ["#F0FDF4", "#DCFCE7"],
  },
  CARDIO: {
    image: require("../../images/Cardio.png"),
    lightBg: "#FFF7ED",
    gradientColors: ["#FFF7ED", "#FFEDD5"],
  },
  YOGA: {
    image: require("../../images/YOGA.png"),
    lightBg: "#F5F3FF",
    gradientColors: ["#F5F3FF", "#DDD6FE"],
  },
  CUSTOM: {
    image: require("../../images/Custom Workout.png"),
    lightBg: "#0F172A",
    gradientColors: ["#0F172A", "#1E293B"],
  },
};

export function getWorkoutImage(categoryOrTitle?: string | null): WorkoutImageConfig | null {
  if (!categoryOrTitle) return null;

  const key = categoryOrTitle.trim().toUpperCase().replace(/\s+/g, "_");
  if (WORKOUT_IMAGE_MAP[key]) return WORKOUT_IMAGE_MAP[key];

  const rawKey = categoryOrTitle.trim().toUpperCase();
  if (WORKOUT_IMAGE_MAP[rawKey]) return WORKOUT_IMAGE_MAP[rawKey];

  if (key.includes("WEIGHT") || key.includes("LOSS")) return WORKOUT_IMAGE_MAP["WEIGHT_LOSS"];
  if (key.includes("MUSCLE") || key.includes("GAIN")) return WORKOUT_IMAGE_MAP["MUSCLE_GAIN"];
  if (key.includes("STRENGTH") || key.includes("POWER")) return WORKOUT_IMAGE_MAP["STRENGTH"];
  if (key.includes("CARDIO") || key.includes("RUN")) return WORKOUT_IMAGE_MAP["CARDIO"];
  if (key.includes("YOGA") || key.includes("STRETCH") || key.includes("FLEX")) return WORKOUT_IMAGE_MAP["YOGA"];

  return null;
}

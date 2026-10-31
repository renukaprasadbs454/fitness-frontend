export const FITNESS_GOAL_OPTIONS = [
  "Lose Weight",
  "Gain Weight",
  "Lose Fat",
  "Gain Muscle",
  "Build Stamina",
  "Improve Fitness",
  "Strength Training",
  "Endurance",
  "Maintain Weight"
] as const;

export const GENDER_OPTIONS = [
  "Male",
  "Female",
  "Other",
  "Prefer not to say"
] as const;

export function toLegacyFitnessGoal(goals: string[]): "WEIGHT_LOSS" | "MUSCLE_GAIN" | "STRENGTH" | "ENDURANCE" | "GENERAL_FITNESS" | "REHAB" | null {
  const goal = goals[0];
  if (!goal) return null;
  if (["Lose Weight", "Lose Fat"].includes(goal)) return "WEIGHT_LOSS";
  if (["Gain Weight", "Gain Muscle"].includes(goal)) return "MUSCLE_GAIN";
  if (goal === "Strength Training") return "STRENGTH";
  if (["Build Stamina", "Endurance"].includes(goal)) return "ENDURANCE";
  return "GENERAL_FITNESS";
}

export const LEGACY_FITNESS_GOAL_LABEL: Record<string, string> = {
  WEIGHT_LOSS: "Lose Weight",
  MUSCLE_GAIN: "Gain Muscle",
  STRENGTH: "Strength Training",
  ENDURANCE: "Endurance",
  GENERAL_FITNESS: "Improve Fitness",
  REHAB: "Rehabilitation"
};

export function buildGoalSummary(fitnessGoals: string[]) {
  if (fitnessGoals.length === 0) {
    return "Set your fitness goals";
  }

  if (fitnessGoals.length === 1) {
    return fitnessGoals[0];
  }

  if (fitnessGoals.length === 2) {
    return `${fitnessGoals[0]} and ${fitnessGoals[1]}`;
  }

  return `${fitnessGoals[0]}, ${fitnessGoals[1]} +${fitnessGoals.length - 2} more`;
}

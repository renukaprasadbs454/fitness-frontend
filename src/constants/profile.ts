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


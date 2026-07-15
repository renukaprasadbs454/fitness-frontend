import { create } from "zustand";
import { buildGoalSummary } from "@/constants/profile";

type Credentials = {
  email: string;
  password: string;
};

type Profile = {
  name: string;
  goalSummary: string;
  weight: string;
  height: string;
  fitnessGoals: string[];
};

type AppState = {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  credentials: Credentials;
  profile: Profile;
  completeOnboarding: () => void;
  login: (email: string, password: string) => boolean;
  registerAccount: (payload: { name: string; email: string; password: string }) => void;
  resetPassword: (email: string, password: string) => void;
  updateProfile: (payload: { weight: string; height: string; fitnessGoals: string[] }) => void;
  logout: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  credentials: {
    email: "bobby@fitnerve.com",
    password: "fit123"
  },
  profile: {
    name: "Bobby Mathews",
    goalSummary: "Fat loss and strength building",
    weight: "88kg",
    height: "173cm",
    fitnessGoals: ["Lose Fat", "Strength Training"]
  },
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  login: (email, password) => {
    let isValid = false;

    set((state) => {
      isValid =
        state.credentials.email.toLowerCase() === email.trim().toLowerCase() &&
        state.credentials.password === password;

      return isValid ? { isAuthenticated: true } : {};
    });

    return isValid;
  },
  registerAccount: ({ name, email, password }) =>
    set((state) => ({
      credentials: {
        email: email.trim(),
        password
      },
      profile: {
        ...state.profile,
        name: name.trim()
      }
    })),
  resetPassword: (email, password) =>
    set((state) => ({
      credentials: {
        email: email.trim(),
        password
      },
      isAuthenticated: false,
      profile: state.profile
    })),
  updateProfile: ({ weight, height, fitnessGoals }) =>
    set((state) => ({
      profile: {
        ...state.profile,
        goalSummary: buildGoalSummary(fitnessGoals),
        weight,
        height,
        fitnessGoals
      }
    })),
  logout: () => set({ isAuthenticated: false })
}));

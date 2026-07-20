import { create } from "zustand";
import { buildGoalSummary } from "@/constants/profile";

type Credentials = {
  email: string;
  password: string;
};

type Profile = {
  name: string;
  goalSummary: string;
  age: string;
  weight: string;
  height: string;
  gender: string;
  profileImageUri?: string;
  fitnessGoals: string[];
};

type TransformationPhotos = {
  front?: string;
  back?: string;
  left?: string;
  right?: string;
};

type AppState = {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  credentials: Credentials;
  profile: Profile;
  progressPercentage: number;
  transformationPhotos: TransformationPhotos;
  completeOnboarding: () => void;
  login: (email: string, password: string) => boolean;
  registerAccount: (payload: { name: string; email: string; password: string }) => void;
  resetPassword: (email: string, password: string) => void;
  updateProfile: (payload: {
    age: string;
    weight: string;
    height: string;
    gender: string;
    fitnessGoals: string[];
    profileImageUri?: string;
  }) => void;
  updateProfileImage: (uri: string) => void;
  updateTransformationPhoto: (angle: keyof TransformationPhotos, uri: string) => void;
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
    age: "29",
    weight: "88kg",
    height: "173cm",
    gender: "Male",
    profileImageUri: undefined,
    fitnessGoals: ["Lose Fat", "Strength Training"]
  },
  progressPercentage: 82,
  transformationPhotos: {},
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
  updateProfile: ({ age, weight, height, gender, fitnessGoals, profileImageUri }) =>
    set((state) => ({
      profile: {
        ...state.profile,
        goalSummary: buildGoalSummary(fitnessGoals),
        age,
        weight,
        height,
        gender,
        profileImageUri: profileImageUri ?? state.profile.profileImageUri,
        fitnessGoals
      }
    })),
  updateProfileImage: (uri) =>
    set((state) => ({
      profile: {
        ...state.profile,
        profileImageUri: uri
      }
    })),
  updateTransformationPhoto: (angle, uri) =>
    set((state) => ({
      transformationPhotos: {
        ...state.transformationPhotos,
        [angle]: uri
      }
    })),
  logout: () => set({ isAuthenticated: false })
}));

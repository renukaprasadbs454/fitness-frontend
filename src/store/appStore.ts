import { create } from "zustand";
import { buildGoalSummary } from "@/constants/profile";
import {
  getAuthErrorMessage,
  loginWithPassword,
  logoutFromBackend,
  registerWithPassword,
  requestPasswordReset as requestPasswordResetFlow,
  resetPassword as submitResetPassword,
  restoreAuthSession,
  type AuthSession,
  type AuthUser,
  type PasswordResetRequestResult,
  type PasswordResetResult
} from "@/services/auth.service";

type AppRoute = "MainTabs" | "Login" | "Onboarding";

type Credentials = {
  email: string;
  password: string;
};

type Profile = {
  name: string;
  email: string;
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
  authStatus: "idle" | "loading" | "authenticated" | "unauthenticated";
  isRestoringSession: boolean;
  authSession: AuthSession | null;
  authUser: AuthUser | null;
  profile: Profile;
  progressPercentage: number;
  transformationPhotos: TransformationPhotos;
  completeOnboarding: () => void;
  bootstrapAuth: () => Promise<AppRoute>;
  login: (email: string, password: string) => Promise<AuthSession | null>;
  registerAccount: (payload: { fullName: string; email: string; phone: string; password: string; role: "USER" }) => Promise<{ session: AuthSession | null }>;
  requestPasswordReset: (email: string) => Promise<PasswordResetRequestResult>;
  resetPassword: (payload: { token: string; newPassword: string }) => Promise<PasswordResetResult>;
  updateProfile: (payload: {
    age: string;
    weight: string;
    height: string;
    gender: string;
    fitnessGoals: string[];
    profileImageUri?: string;
  }) => Promise<void>;
  updateProfileImage: (uri: string) => void;
  updateTransformationPhoto: (angle: keyof TransformationPhotos, uri: string) => void;
  logout: () => Promise<void>;
};

const defaultProfile: Profile = {
  name: "Bobby Mathews",
  email: "bobby@fitnerve.com",
  goalSummary: "Fat loss and strength building",
  age: "29",
  weight: "88kg",
  height: "173cm",
  gender: "Male",
  profileImageUri: undefined,
  fitnessGoals: ["Lose Fat", "Strength Training"]
};

function formatMeasurement(value: string | number | undefined, suffix: "kg" | "cm") {
  if (value === undefined || value === null) {
    return "";
  }

  const text = String(value).trim();

  if (!text) {
    return "";
  }

  return text.toLowerCase().endsWith(suffix) ? text : `${text}${suffix}`;
}

function mapUserToProfile(user: AuthUser | null | undefined, previousProfile: Profile): Profile {
  if (!user) {
    return previousProfile;
  }

  const fitnessGoals = Array.isArray(user.fitnessGoals) && user.fitnessGoals.length > 0 ? user.fitnessGoals : previousProfile.fitnessGoals;
  const displayName = user.fullName ?? user.name;

  return {
    ...previousProfile,
    name: typeof displayName === "string" && displayName.trim() ? displayName.trim() : previousProfile.name,
    email: typeof user.email === "string" && user.email.trim() ? user.email.trim() : previousProfile.email,
    goalSummary: typeof user.goalSummary === "string" && user.goalSummary.trim() ? user.goalSummary : buildGoalSummary(fitnessGoals),
    age: user.age !== undefined ? String(user.age) : previousProfile.age,
    weight: user.weight !== undefined ? formatMeasurement(user.weight, "kg") || previousProfile.weight : previousProfile.weight,
    height: user.height !== undefined ? formatMeasurement(user.height, "cm") || previousProfile.height : previousProfile.height,
    gender: typeof user.gender === "string" && user.gender.trim() ? user.gender : previousProfile.gender,
    profileImageUri: typeof user.profileImageUri === "string" ? user.profileImageUri : previousProfile.profileImageUri,
    fitnessGoals
  };
}

function resolveAuthState(session: AuthSession | null) {
  return session?.accessToken ? { isAuthenticated: true, authStatus: "authenticated" as const } : { isAuthenticated: false, authStatus: "unauthenticated" as const };
}

export const useAppStore = create<AppState>((set, get) => ({
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  authStatus: "idle",
  isRestoringSession: false,
  authSession: null,
  authUser: null,
  profile: defaultProfile,
  progressPercentage: 82,
  transformationPhotos: {},
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  bootstrapAuth: async () => {
    set({ isRestoringSession: true, authStatus: "loading" });

    try {
      const session = await restoreAuthSession();

      if (session) {
        set((state) => ({
          ...resolveAuthState(session),
          authSession: session,
          authUser: session.user ?? null,
          profile: mapUserToProfile(session.user ?? null, state.profile)
        }));

        return "MainTabs";
      }

      const nextRoute: AppRoute = get().hasCompletedOnboarding ? "Login" : "Onboarding";
      set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null });
      return nextRoute;
    } catch {
      const nextRoute: AppRoute = get().hasCompletedOnboarding ? "Login" : "Onboarding";
      set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null });
      return nextRoute;
    } finally {
      set({ isRestoringSession: false });
    }
  },
  login: async (email, password) => {
    set({ authStatus: "loading" });

    try {
      const result = await loginWithPassword({ email, password });

      set((state) => ({
        ...resolveAuthState(result.session ?? null),
        authSession: result.session ?? null,
        authUser: result.user ?? null,
        profile: mapUserToProfile(result.user ?? null, state.profile)
      }));

      return result.session;
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  registerAccount: async ({ fullName, email, phone, password, role }) => {
    set({ authStatus: "loading" });

    try {
      const result = await registerWithPassword({ fullName, email, phone, password, role });

      if (result.session) {
        set((state) => ({
          ...resolveAuthState(result.session ?? null),
          authSession: result.session ?? null,
          authUser: result.user ?? null,
          profile: mapUserToProfile(result.user ?? null, state.profile)
        }));
      } else {
        set({ authStatus: "unauthenticated", isAuthenticated: false, authSession: null, authUser: null });
      }

      return { session: result.session };
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  requestPasswordReset: async (email) => requestPasswordResetFlow({ email }),
  resetPassword: async (payload) => {
    set({ authStatus: "loading" });

    try {
      const result = await submitResetPassword(payload);

      if (result.session) {
        set((state) => ({
          ...resolveAuthState(result.session ?? null),
          authSession: result.session ?? null,
          authUser: result.user ?? null,
          profile: mapUserToProfile(result.user ?? null, state.profile)
        }));
      } else {
        await logoutFromBackend();
        set({ authStatus: "unauthenticated", isAuthenticated: false, authSession: null, authUser: null });
      }

      return { session: result.session };
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  updateProfile: async ({ age, weight, height, gender, fitnessGoals, profileImageUri }) =>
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
  logout: async () => {
    await logoutFromBackend();
    set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null });
  }
}));

import { create } from "zustand";
import { buildGoalSummary, LEGACY_FITNESS_GOAL_LABEL } from "@/constants/profile";
import {
  getAuthErrorMessage,
  loginWithPassword,
  logoutFromBackend,
  registerWithPassword,
  requestPasswordReset as requestPasswordResetFlow,
  resendOtp as resendOtpFlow,
  resetPassword as submitResetPassword,
  restoreAuthSession,
  verifyEmail as verifyEmailFlow,
  type AuthSession,
  type AuthUser,
  type PasswordResetRequestResult,
  type PasswordResetResult
} from "@/services/auth.service";
import { getMe } from "@/services/user.service";
import { resolveMediaUrl } from "@/services/apiClient";
import { saveAuthSession } from "@/services/sessionStorage";

type AppRoute = "MainTabs" | "Login" | "Onboarding";

type Credentials = {
  email: string;
  password: string;
};

type Profile = {
  name: string;
  username: string;
  email: string;
  goalSummary: string;
  age: string;
  weight: string;
  height: string;
  gender: string;
  profileImageUri?: string;
  fitnessGoals: string[];
};

type AppState = {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  authStatus: "idle" | "loading" | "authenticated" | "unauthenticated";
  isRestoringSession: boolean;
  authSession: AuthSession | null;
  authUser: AuthUser | null;
  profile: Profile;
  todaySteps: number;
  unreadNotificationCount: number;
  completeOnboarding: () => void;
  bootstrapAuth: () => Promise<AppRoute>;
  login: (email: string, password: string) => Promise<AuthSession | null>;
  registerAccount: (payload: { fullName: string; email: string; phone: string; password: string; role: "USER"; privacyNoticeAccepted: true; privacyNoticeVersion: string; termsAccepted: true; termsVersion: string }) => Promise<{ session: AuthSession | null; requiresVerification: boolean; email: string }>;
  verifyEmail: (email: string, code: string) => Promise<AuthSession | null>;
  resendOtp: (email: string, purpose: "REGISTRATION" | "PASSWORD_RESET") => Promise<void>;
  requestPasswordReset: (email: string) => Promise<PasswordResetRequestResult>;
  resetPassword: (payload: { email: string; code: string; newPassword: string }) => Promise<PasswordResetResult>;
  refreshProfile: () => Promise<void>;
  setTodaySteps: (steps: number) => void;
  setUnreadNotificationCount: (count: number) => void;
  updateProfile: (payload: {
    name: string;
    username?: string;
    age: string;
    weight: string;
    height: string;
    gender: string;
    fitnessGoals: string[];
    profileImageUri?: string;
  }) => Promise<void>;
  updateProfileImage: (uri: string | undefined) => void;
  logout: () => Promise<void>;
};

// Nothing is shown until the signed-in account provides it (this used to be a demo person,
// "Bobby Mathews, 88kg, 173cm", which new users saw as their own stats).
const emptyProfile: Profile = {
  name: "",
  username: "",
  email: "",
  goalSummary: "",
  age: "",
  weight: "",
  height: "",
  gender: "",
  profileImageUri: undefined,
  fitnessGoals: []
};

// Cached profile values may only fill gaps for the same account, never for a different person.
function isSameUser(current: AuthUser | null | undefined, next: AuthUser | null | undefined) {
  return Boolean(current?.id && next?.id && current.id === next.id);
}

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

const GENDER_ENUM_TO_LABEL: Record<string, string> = {
  MALE: "Male",
  FEMALE: "Female",
  OTHER: "Other",
  PREFER_NOT_TO_SAY: "Prefer not to say"
};

type ServerProfile = {
  profileImageUrl?: string | null;
  age?: number | string | null;
  weightKg?: number | string | null;
  heightCm?: number | string | null;
  gender?: string | null;
  goal?: string | null;
  fitnessGoals?: string[] | null;
};

function mapUserToProfile(user: AuthUser | null | undefined, cachedProfile: Profile, sameUser: boolean): Profile {
  if (!user) {
    return sameUser ? cachedProfile : emptyProfile;
  }
  const previousProfile = sameUser ? cachedProfile : emptyProfile;

  // The backend nests physical-stat fields (age/weight/height/gender/photo)
  // under `user.profile` (the UserProfile table) — they are never flat on
  // the user object itself, unlike fullName/email/role.
  const serverProfile = (user.profile && typeof user.profile === "object" ? (user.profile as ServerProfile) : {});

  const fitnessGoals = Array.isArray(serverProfile.fitnessGoals)
    ? serverProfile.fitnessGoals
    : Array.isArray(user.fitnessGoals)
      ? user.fitnessGoals
      : serverProfile.goal
        ? [LEGACY_FITNESS_GOAL_LABEL[serverProfile.goal] ?? serverProfile.goal]
        : previousProfile.fitnessGoals;
  const displayName = user.fullName ?? user.name;
  const genderLabel = typeof serverProfile.gender === "string" ? GENDER_ENUM_TO_LABEL[serverProfile.gender] ?? serverProfile.gender : undefined;

  return {
    ...previousProfile,
    name: typeof displayName === "string" && displayName.trim() ? displayName.trim() : previousProfile.name,
    username: typeof user.username === "string" && user.username.trim() ? user.username.trim() : previousProfile.username,
    email: typeof user.email === "string" && user.email.trim() ? user.email.trim() : previousProfile.email,
    goalSummary: typeof user.goalSummary === "string" && user.goalSummary.trim() ? user.goalSummary : buildGoalSummary(fitnessGoals),
    age: serverProfile.age !== undefined && serverProfile.age !== null ? String(serverProfile.age) : previousProfile.age,
    weight:
      serverProfile.weightKg !== undefined && serverProfile.weightKg !== null
        ? formatMeasurement(serverProfile.weightKg, "kg") || previousProfile.weight
        : previousProfile.weight,
    height:
      serverProfile.heightCm !== undefined && serverProfile.heightCm !== null
        ? formatMeasurement(serverProfile.heightCm, "cm") || previousProfile.height
        : previousProfile.height,
    gender: genderLabel && genderLabel.trim() ? genderLabel : previousProfile.gender,
    profileImageUri:
      serverProfile.profileImageUrl === null
        ? undefined
        : typeof serverProfile.profileImageUrl === "string" && serverProfile.profileImageUrl
          ? resolveMediaUrl(serverProfile.profileImageUrl)
          : previousProfile.profileImageUri,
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
  profile: emptyProfile,
  todaySteps: 0,
  unreadNotificationCount: 0,
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  bootstrapAuth: async () => {
    set({ isRestoringSession: true, authStatus: "loading" });

    try {
      const session = await restoreAuthSession();

      if (session) {
        // Render cached account data immediately, then refresh assignment/role
        // in the background so startup does not wait on a network request.
        const restoredUser = session.user ?? null;
        set((state) => ({
          ...resolveAuthState(session),
          authSession: session,
          authUser: restoredUser,
          profile: mapUserToProfile(restoredUser, state.profile, isSameUser(state.authUser, restoredUser))
        }));

        // Refresh role and assignment without blocking the initial screen.
        if (restoredUser?.id) {
          void getMe().then(async (freshUser) => {
            session.user = freshUser;
            await saveAuthSession(session);
            set((state) => ({ authUser: freshUser, profile: mapUserToProfile(freshUser, state.profile, isSameUser(state.authUser, freshUser)) }));
          }).catch(() => undefined);
        }

        return "MainTabs";
      }

      const nextRoute: AppRoute = get().hasCompletedOnboarding ? "Login" : "Onboarding";
      set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null, unreadNotificationCount: 0 });
      return nextRoute;
    } catch {
      const nextRoute: AppRoute = get().hasCompletedOnboarding ? "Login" : "Onboarding";
      set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null, unreadNotificationCount: 0 });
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
        profile: mapUserToProfile(result.user ?? null, state.profile, isSameUser(state.authUser, result.user))
      }));

      return result.session;
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  registerAccount: async ({ fullName, email, phone, password, role, privacyNoticeAccepted, privacyNoticeVersion, termsAccepted, termsVersion }) => {
    set({ authStatus: "loading" });

    try {
      const result = await registerWithPassword({ fullName, email, phone, password, role, privacyNoticeAccepted, privacyNoticeVersion, termsAccepted, termsVersion });

      if (result.session) {
        set((state) => ({
          ...resolveAuthState(result.session ?? null),
          authSession: result.session ?? null,
          authUser: result.user ?? null,
          profile: mapUserToProfile(result.user ?? null, state.profile, isSameUser(state.authUser, result.user))
        }));
      } else {
        set({ authStatus: "unauthenticated", isAuthenticated: false, authSession: null, authUser: null, unreadNotificationCount: 0 });
      }

      return { session: result.session, requiresVerification: result.requiresVerification, email: result.email };
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  verifyEmail: async (email, code) => {
    set({ authStatus: "loading" });

    try {
      const result = await verifyEmailFlow({ email, code });

      set((state) => ({
        ...resolveAuthState(result.session ?? null),
        authSession: result.session ?? null,
        authUser: result.user ?? null,
        profile: mapUserToProfile(result.user ?? null, state.profile, isSameUser(state.authUser, result.user))
      }));

      return result.session;
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  resendOtp: async (email, purpose) => {
    await resendOtpFlow({ email, purpose });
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
          profile: mapUserToProfile(result.user ?? null, state.profile, isSameUser(state.authUser, result.user))
        }));
      } else {
        await logoutFromBackend();
        set({ authStatus: "unauthenticated", isAuthenticated: false, authSession: null, authUser: null, unreadNotificationCount: 0 });
      }

      return { session: result.session };
    } catch (error) {
      set({ authStatus: "unauthenticated" });
      throw error instanceof Error ? error : new Error(getAuthErrorMessage(error));
    }
  },
  refreshProfile: async () => {
    try {
      const user = await getMe();
      set((state) => ({ authUser: user, profile: mapUserToProfile(user, state.profile, isSameUser(state.authUser, user)) }));
    } catch {
      // Non-fatal — keep whatever profile data is already cached locally.
    }
  },
  setTodaySteps: (steps) => set({ todaySteps: steps }),
  setUnreadNotificationCount: (count) => set({ unreadNotificationCount: Math.max(0, count) }),
  updateProfile: async ({ name, username, age, weight, height, gender, fitnessGoals, profileImageUri }) =>
    set((state) => ({
      profile: {
        ...state.profile,
        name,
        username: username ?? state.profile.username,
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
  logout: async () => {
    const refreshToken = get().authSession?.refreshToken;
    await logoutFromBackend(refreshToken);
    // Clear the profile too, so the next person to sign in on this device never sees it.
    set({ isAuthenticated: false, authStatus: "unauthenticated", authSession: null, authUser: null, profile: emptyProfile, unreadNotificationCount: 0 });
  }
}));

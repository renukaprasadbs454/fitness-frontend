import { NavigatorScreenParams } from "@react-navigation/native";

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  VerifyOtp: { email: string; purpose: "REGISTRATION" | "PASSWORD_RESET" };
  ResetPassword: { email: string; code: string };
  EditProfile: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  BMICalculator: undefined;
  CalorieCalculator: undefined;
  ProgressTracker: undefined;
  WorkoutDetails: { workoutId: string };
  Booking: { coachId?: string } | undefined;
  GoogleCalendarPreview: undefined;
  Activity: undefined;
  Coaches: undefined;
  CoachDetail: { coachId: string };
  Notifications: undefined;
  Content: undefined;
  ContentDetail: { slug: string };
};

export type MainTabParamList = {
  Home: undefined;
  Workouts: undefined;
  Chat: undefined;
  Appointments: undefined;
  Profile: undefined;
};


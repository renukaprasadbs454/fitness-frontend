import { NavigatorScreenParams } from "@react-navigation/native";
import type { ProgressPhotoSession } from "@/services/progress.service";
import type { Product } from "@/services/commerce.service";

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  VerifyOtp: { email: string; purpose: "REGISTRATION" | "PASSWORD_RESET" };
  ResetPassword: { email: string; code: string };
  EditProfile: undefined;
  CoachProfile: undefined;
  AssignWorkout: undefined;
  ScheduleSession: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  BMICalculator: undefined;
  CalorieCalculator: undefined;
  ProgressTracker: undefined;
  TransformationHistory: undefined;
  TransformationSessionDetail: { session: ProgressPhotoSession };
  WorkoutDetails: { workoutId: string };
  CreateCustomWorkout: undefined;
  CustomWorkoutDetails: { customWorkoutId: string };
  Booking: {
    coachId?: string;
    bookingKind?: "STANDARD" | "CONSULTATION" | "SESSION_CREDIT";
    consultationVerification?: "SMS" | "ACCOUNT_PHONE";
    hasConsultationPhone?: boolean;
  } | undefined;
  GoogleCalendarPreview: undefined;
  Activity: undefined;
  ActivityFeed: undefined;
  Privacy: undefined;
  Packages: { coachId?: string } | undefined;
  PaymentMethods: { product: Product; coachId?: string } | undefined;
  HelpCenter: undefined;
  Coaches: undefined;
  CoachDetail: { coachId: string };
  Notifications: undefined;
  Content: undefined;
  ContentDetail: { slug: string };
};

export type MainTabParamList = {
  Home: undefined;
  Workouts: undefined;
  Chat: { roomId?: string } | undefined;
  Appointments: undefined;
  Profile: undefined;
};

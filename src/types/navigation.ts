import { NavigatorScreenParams } from "@react-navigation/native";

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  OtpVerification: { email: string };
  ResetPassword: { email: string };
  EditProfile: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  BMICalculator: undefined;
  CalorieCalculator: undefined;
  ProgressTracker: undefined;
  WorkoutDetails: { workoutId: string };
  Booking: undefined;
  GoogleCalendarPreview: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Workouts: undefined;
  Chat: undefined;
  Appointments: undefined;
  Profile: undefined;
};

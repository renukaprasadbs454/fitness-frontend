import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { colors } from "@/theme/colors";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import { SplashScreen } from "@/screens/SplashScreen";
import { OnboardingScreen } from "@/screens/OnboardingScreen";
import { LoginScreen } from "@/screens/LoginScreen";
import { RegisterScreen } from "@/screens/RegisterScreen";
import { ForgotPasswordScreen } from "@/screens/ForgotPasswordScreen";
import { OtpVerificationScreen } from "@/screens/OtpVerificationScreen";
import { ResetPasswordScreen } from "@/screens/ResetPasswordScreen";
import { EditProfileScreen } from "@/screens/EditProfileScreen";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { WorkoutsScreen } from "@/screens/WorkoutsScreen";
import { ChatScreen } from "@/screens/ChatScreen";
import { AppointmentsScreen } from "@/screens/AppointmentsScreen";
import { ProfileScreen } from "@/screens/ProfileScreen";
import { WorkoutDetailsScreen } from "@/screens/WorkoutDetailsScreen";
import { BMICalculatorScreen } from "@/screens/BMICalculatorScreen";
import { CalorieCalculatorScreen } from "@/screens/CalorieCalculatorScreen";
import { ProgressTrackerScreen } from "@/screens/ProgressTrackerScreen";
import { BookingScreen } from "@/screens/BookingScreen";
import { GoogleCalendarPreview } from "@/screens/GoogleCalendarPreview";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: {
          height: 72,
          paddingTop: 8,
          paddingBottom: 12,
          borderTopWidth: 0,
          backgroundColor: "#FFFFFF"
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<keyof MainTabParamList, keyof typeof MaterialCommunityIcons.glyphMap> = {
            Home: "home-variant",
            Workouts: "dumbbell",
            Chat: "chat-processing",
            Appointments: "calendar-month",
            Profile: "account-circle"
          };
          return <MaterialCommunityIcons name={icons[route.name]} size={size} color={color} />;
        }
      })}
    >
      <Tabs.Screen name="Home" component={DashboardScreen} />
      <Tabs.Screen name="Workouts" component={WorkoutsScreen} />
      <Tabs.Screen name="Chat" component={ChatScreen} />
      <Tabs.Screen name="Appointments" component={AppointmentsScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Booking" component={BookingScreen} />
      <Stack.Screen name="GoogleCalendarPreview" component={GoogleCalendarPreview} />
      <Stack.Screen name="BMICalculator" component={BMICalculatorScreen} />
      <Stack.Screen name="CalorieCalculator" component={CalorieCalculatorScreen} />
      <Stack.Screen name="ProgressTracker" component={ProgressTrackerScreen} />
      <Stack.Screen name="WorkoutDetails" component={WorkoutDetailsScreen} />
    </Stack.Navigator>
  );
}

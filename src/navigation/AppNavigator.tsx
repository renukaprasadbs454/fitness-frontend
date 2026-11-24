import MaterialCommunityIcons from "@/components/Icon";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AppState, View } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";
import { useAppStore } from "@/store/appStore";
import { SplashScreen } from "@/screens/SplashScreen";
import { OnboardingScreen } from "@/screens/OnboardingScreen";
import { LoginScreen } from "@/screens/LoginScreen";
import { RegisterScreen } from "@/screens/RegisterScreen";
import { ForgotPasswordScreen } from "@/screens/ForgotPasswordScreen";
import { VerifyOtpScreen } from "@/screens/VerifyOtpScreen";
import { ResetPasswordScreen } from "@/screens/ResetPasswordScreen";
import { EditProfileScreen } from "@/screens/EditProfileScreen";
import { CoachProfileScreen } from "@/screens/CoachProfileScreen";
import { AssignWorkoutScreen } from "@/screens/AssignWorkoutScreen";
import { ScheduleSessionScreen } from "@/screens/ScheduleSessionScreen";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { WorkoutsScreen } from "@/screens/WorkoutsScreen";
import { ChatScreen } from "@/screens/ChatScreen";
import { AppointmentsScreen } from "@/screens/AppointmentsScreen";
import { ProfileScreen } from "@/screens/ProfileScreen";
import { WorkoutDetailsScreen } from "@/screens/WorkoutDetailsScreen";
import { CreateCustomWorkoutScreen } from "@/screens/CreateCustomWorkoutScreen";
import { CustomWorkoutDetailsScreen } from "@/screens/CustomWorkoutDetailsScreen";
import { BMICalculatorScreen } from "@/screens/BMICalculatorScreen";
import { CalorieCalculatorScreen } from "@/screens/CalorieCalculatorScreen";
import { ProgressTrackerScreen } from "@/screens/ProgressTrackerScreen";
import { TransformationHistoryScreen } from "@/screens/TransformationHistoryScreen";
import { TransformationSessionDetailScreen } from "@/screens/TransformationSessionDetailScreen";
import { BookingScreen } from "@/screens/BookingScreen";
import { GoogleCalendarPreview } from "@/screens/GoogleCalendarPreview";
import { ActivityScreen } from "@/screens/ActivityScreen";
import { ActivityFeedScreen } from "@/screens/ActivityFeedScreen";
import { PrivacyScreen } from "@/screens/PrivacyScreen";
import { PaymentMethodsScreen } from "@/screens/PaymentMethodsScreen";
import { PackagesScreen } from "@/screens/PackagesScreen";
import { HelpCenterScreen } from "@/screens/HelpCenterScreen";
import { CoachesScreen } from "@/screens/CoachesScreen";
import { CoachDetailScreen } from "@/screens/CoachDetailScreen";
import { NotificationsScreen } from "@/screens/NotificationsScreen";
import { ContentScreen } from "@/screens/ContentScreen";
import { ContentDetailScreen } from "@/screens/ContentDetailScreen";
import { getRooms } from "@/services/chat.service";
import { connectChatSocket, disconnectChatSocket, onMessageNew, onMessageStatus, onSocketConnect } from "@/services/chatSocket";
import { preparePushNotifications } from "@/services/pushRegistration";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

// Tab screens have no header, and Android 15+ draws apps under the status bar, so their
// titles sat beneath the clock. Pad them by the status-bar inset (0 on the web).
// Chat is left out: its gradient header is designed to sit behind the status bar.
function withStatusBarInset(Screen: React.ComponentType<any>) {
  function InsetScreen(props: any) {
    const { top } = useSafeAreaInsets();
    return (
      <View style={{ flex: 1, paddingTop: top }} className="bg-background">
        <Screen {...props} />
      </View>
    );
  }
  InsetScreen.displayName = `WithStatusBarInset(${Screen.displayName ?? Screen.name ?? "Screen"})`;
  return InsetScreen;
}

const TAB_COMPONENTS: Record<keyof MainTabParamList, React.ComponentType<any>> = {
  Home: withStatusBarInset(DashboardScreen),
  Workouts: withStatusBarInset(WorkoutsScreen),
  Chat: ChatScreen,
  Appointments: withStatusBarInset(AppointmentsScreen),
  Profile: withStatusBarInset(ProfileScreen)
};

export function AppNavigator() {
  const role = useAppStore((s) => s.authUser?.role ?? "USER");
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const accessToken = useAppStore((s) => s.authSession?.accessToken);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  // Devices with a home-indicator (iPhone X+) need the tab bar to grow by the
  // bottom safe-area inset, or its lowest row sits under the gesture area;
  // devices without one (Android nav bar, iPhone SE) get a normal-size bar.
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (isAuthenticated && accessToken) void preparePushNotifications();
  }, [isAuthenticated, accessToken]);

  const refreshChatUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setChatUnreadCount(0);
      return;
    }
    try {
      const rooms = await getRooms();
      setChatUnreadCount(rooms.reduce((total, room) => total + (room.unreadCount || 0), 0));
    } catch {
      // A temporary network failure should not remove the last known badge.
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshChatUnreadCount();
    const timer = setInterval(() => void refreshChatUnreadCount(), 30000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshChatUnreadCount();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refreshChatUnreadCount]);

  // Keep chat delivery and unread counts alive while the member is on any tab.
  // This also refreshes the badge immediately for messages delivered over the
  // personal Socket.IO room instead of waiting for the periodic REST refresh.
  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectChatSocket();
      return;
    }
    connectChatSocket(accessToken);
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { void refreshChatUnreadCount(); }, 150);
    };
    const offMessage = onMessageNew(scheduleRefresh);
    const offStatus = onMessageStatus(scheduleRefresh);
    const offConnect = onSocketConnect(scheduleRefresh);
    return () => {
      clearTimeout(refreshTimer);
      offMessage();
      offStatus();
      offConnect();
      disconnectChatSocket();
    };
  }, [isAuthenticated, accessToken, refreshChatUnreadCount]);

  const tabsForRole: Array<keyof MainTabParamList> = role === "COACH" ? ["Home", "Chat", "Appointments", "Profile"] : ["Home", "Workouts", "Chat", "Appointments", "Profile"];

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="CoachProfile" component={CoachProfileScreen} />
      <Stack.Screen name="AssignWorkout" component={AssignWorkoutScreen} />
      <Stack.Screen name="ScheduleSession" component={ScheduleSessionScreen} />
      <Stack.Screen name="MainTabs">
        {() => (
          <Tabs.Navigator
            backBehavior="history"
            screenOptions={({ route }) => ({
              headerShown: false,
              tabBarActiveTintColor: colors.primary,
              tabBarInactiveTintColor: "#94A3B8",
              tabBarBadge: route.name === "Chat" && chatUnreadCount > 0
                ? (chatUnreadCount > 99 ? "99+" : chatUnreadCount)
                : undefined,
              tabBarBadgeStyle: { backgroundColor: "#EF4444", color: "#FFFFFF", fontSize: 10 },
              tabBarStyle: {
                height: 60 + insets.bottom,
                paddingTop: 8,
                paddingBottom: insets.bottom + 8,
                borderTopWidth: 0,
                backgroundColor: "#FFFFFF"
              },
              tabBarIcon: ({ color, size }) => {
                const icons: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
                  Home: "home-variant",
                  Workouts: "dumbbell",
                  Chat: "chat-processing",
                  Appointments: "calendar-month",
                  Profile: "account-circle"
                };
                // @ts-ignore
                return <MaterialCommunityIcons name={icons[route.name]} size={size} color={color} />;
              }
            })}
          >
            {tabsForRole.map((tab) => (
              <Tabs.Screen key={tab} name={tab} component={TAB_COMPONENTS[tab]} />
            ))}
          </Tabs.Navigator>
        )}
      </Stack.Screen>
      <Stack.Screen name="Booking" component={BookingScreen} />
      <Stack.Screen name="GoogleCalendarPreview" component={GoogleCalendarPreview} />
      <Stack.Screen name="BMICalculator" component={BMICalculatorScreen} />
      <Stack.Screen name="CalorieCalculator" component={CalorieCalculatorScreen} />
      <Stack.Screen name="ProgressTracker" component={ProgressTrackerScreen} />
      <Stack.Screen name="TransformationHistory" component={TransformationHistoryScreen} />
      <Stack.Screen name="TransformationSessionDetail" component={TransformationSessionDetailScreen} />
      <Stack.Screen name="WorkoutDetails" component={WorkoutDetailsScreen} />
      <Stack.Screen name="CreateCustomWorkout" component={CreateCustomWorkoutScreen} />
      <Stack.Screen name="CustomWorkoutDetails" component={CustomWorkoutDetailsScreen} />
      <Stack.Screen name="Activity" component={ActivityScreen} />
      <Stack.Screen name="ActivityFeed" component={ActivityFeedScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Packages" component={PackagesScreen} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="Coaches" component={CoachesScreen} />
      <Stack.Screen name="CoachDetail" component={CoachDetailScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Content" component={ContentScreen} />
      <Stack.Screen name="ContentDetail" component={ContentDetailScreen} />
    </Stack.Navigator>
  );
}

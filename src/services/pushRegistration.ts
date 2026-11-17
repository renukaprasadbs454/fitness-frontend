import * as Notifications from "expo-notifications";
import { Alert, Platform } from "react-native";
import { getPrivacyDashboard, setPrivacyConsent } from "./privacy.service";
import { registerPushDevice, unregisterPushDevice } from "./notification.service";

let promptOpen = false;
let consentCheckInFlight = false;
let promptedThisRun = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

async function setupAndroidNotificationChannels() {
  if (Platform.OS !== "android") return;

  // 1. Meetings & Appointment updates (high importance, sound, vibration)
  await Notifications.setNotificationChannelAsync("meetings", {
    name: "Sessions & Meeting Updates",
    description: "Reminders for scheduled coach sessions, booking confirmations, cancellations, and reschedules.",
    importance: Notifications.AndroidImportance.HIGH,
    sound: "default",
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#38BDF8",
    enableLights: true,
    enableVibrate: true,
    showBadge: true
  });

  // 2. Workout reminders & assignments (high importance, sound, vibration)
  await Notifications.setNotificationChannelAsync("workouts", {
    name: "Workout Reminders",
    description: "Daily exercise reminders and coach workout plan assignments.",
    importance: Notifications.AndroidImportance.HIGH,
    sound: "default",
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#22C55E",
    enableLights: true,
    enableVibrate: true,
    showBadge: true
  });

  // 3. Coach messages (high importance, sound, vibration)
  await Notifications.setNotificationChannelAsync("messages", {
    name: "Coach Messages",
    description: "Direct messages and chat alerts from your assigned coach.",
    importance: Notifications.AndroidImportance.HIGH,
    sound: "default",
    vibrationPattern: [0, 200, 200, 200],
    lightColor: "#A855F7",
    enableLights: true,
    enableVibrate: true,
    showBadge: true
  });

  // 4. Announcements & platform alerts
  await Notifications.setNotificationChannelAsync("announcements", {
    name: "Announcements & Platform Alerts",
    description: "Broadcast announcements and platform news from administrators.",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: "default",
    lightColor: "#F59E0B",
    showBadge: true
  });

  // 5. Default fallback channel
  await Notifications.setNotificationChannelAsync("default", {
    name: "FitNerve Updates",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: "default",
    showBadge: true
  });
}

async function requestPermissionAndGetDeviceToken() {
  if (Platform.OS === "web") return null;

  await setupAndroidNotificationChannels();

  let permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) {
    permissions = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
      android: {}
    });
  }
  if (!permissions.granted) return null;

  try {
    const token = await Notifications.getDevicePushTokenAsync();
    if (token?.data) return String(token.data);
  } catch (err) {
    // If native FCM token resolution fails (e.g. preview environment), attempt Expo token fallback
    try {
      const expoToken = await Notifications.getExpoPushTokenAsync();
      if (expoToken?.data) return String(expoToken.data);
    } catch {
      // both failed
    }
  }

  return null;
}

/**
 * Listens for user taps on push notifications and routes to the relevant app screen.
 */
export function setupNotificationResponseListener(navigationRef: any) {
  if (Platform.OS === "web") return () => {};

  // Cold boot: Check if app was opened via a notification tap
  void Notifications.getLastNotificationResponseAsync().then((response) => {
    if (response) {
      handleNotificationNavigation(response, navigationRef);
    }
  });

  // Warm/Foreground: Listen for user tapping a received notification banner
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    handleNotificationNavigation(response, navigationRef);
  });

  return () => {
    subscription.remove();
  };
}

function handleNotificationNavigation(response: Notifications.NotificationResponse, navigationRef: any) {
  try {
    const data = response?.notification?.request?.content?.data || {};
    const type = data.type as string | undefined;

    if (!navigationRef?.isReady?.()) return;

    if (type === "APPOINTMENT_REMINDER" || type === "APPOINTMENT_CHANGED") {
      navigationRef.navigate("MainTabs", { screen: "Appointments" });
    } else if (type === "WORKOUT_REMINDER" || type === "WORKOUT_ASSIGNED") {
      navigationRef.navigate("MainTabs", { screen: "Workouts" });
    } else if (type === "COACH_MESSAGE") {
      navigationRef.navigate("MainTabs", { screen: "Chat" });
    } else if (type === "ANNOUNCEMENT" || type === "SYSTEM") {
      navigationRef.navigate("Notifications");
    } else {
      navigationRef.navigate("MainTabs", { screen: "Home" });
    }
  } catch (err) {
    // Non-blocking navigation error
  }
}

/** Ask at the first authenticated app use, and only register after both OS
 * permission and the app's recorded privacy consent are granted. */
export async function preparePushNotifications() {
  if (Platform.OS === "web" || consentCheckInFlight) return;
  consentCheckInFlight = true;
  try {
    const privacy = await getPrivacyDashboard();
    if (privacy.currentConsents.notifications) {
      const token = await requestPermissionAndGetDeviceToken();
      if (token) await registerPushDevice(token);
      return;
    }
    if (promptedThisRun || promptOpen) return;
    promptedThisRun = true;
    promptOpen = true;
    Alert.alert(
      "Enable FitNerve notifications?",
      "Get meeting reminders, schedule updates, coach messages, and workout reminders. You can change this later in Profile → Privacy & Security.",
      [
        { text: "Not now", style: "cancel", onPress: () => { promptOpen = false; } },
        { text: "Continue", onPress: () => {
          promptOpen = false;
          void (async () => {
            try {
              const token = await requestPermissionAndGetDeviceToken();
              if (token) {
                await setPrivacyConsent("notifications", true);
                await registerPushDevice(token);
              }
            } catch {
              // Permissions or push setup can be enabled again from privacy settings.
            }
          })();
        } }
      ],
      { cancelable: true, onDismiss: () => { promptOpen = false; } }
    );
  } catch {
    // A temporary API failure must not block app startup; retry on the next
    // authenticated session or when the user opens Privacy & Security.
  } finally {
    consentCheckInFlight = false;
  }
}

export async function enablePushNotificationsFromSettings() {
  if (Platform.OS === "web") {
    await setPrivacyConsent("notifications", true);
    return;
  }
  const token = await requestPermissionAndGetDeviceToken();
  if (!token) throw new Error("Allow notifications in your device settings to receive FitNerve updates.");
  await setPrivacyConsent("notifications", true);
  await registerPushDevice(token);
}

export async function disablePushNotificationsFromSettings() {
  await setPrivacyConsent("notifications", false);
  if (Platform.OS !== "web") {
    try {
      const token = await Notifications.getDevicePushTokenAsync();
      if (token.data) await unregisterPushDevice(String(token.data));
    } catch {
      // Consent is already withdrawn; stale device tokens will not receive sends.
    }
  }
}

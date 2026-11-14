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

async function requestPermissionAndGetDeviceToken() {
  if (Platform.OS === "web") return null;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "FitNerve updates",
      importance: Notifications.AndroidImportance.DEFAULT
    });
  }

  let permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) permissions = await Notifications.requestPermissionsAsync();
  if (!permissions.granted) return null;

  const token = await Notifications.getDevicePushTokenAsync();
  return token.data ? String(token.data) : null;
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
      "Get coach messages, appointment updates, and workout reminders. You can change this later in Profile → Privacy & Security.",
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

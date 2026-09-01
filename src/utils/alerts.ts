import { Alert, Platform } from "react-native";

/**
 * react-native-web's Alert.alert() is a total no-op — it never renders
 * anything and never invokes button callbacks (see
 * node_modules/react-native-web/src/exports/Alert/index.js). Any
 * Alert.alert()-based confirm or notice silently does nothing when the app
 * runs via `expo start --web`. These helpers fall back to window.confirm /
 * window.alert on web so the same call works on native and web.
 */

export function confirmAction(title: string, message: string, onConfirm: () => void, confirmLabel = "Confirm") {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm }
  ]);
}

export function notify(title: string, message?: string) {
  if (Platform.OS === "web") {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }

  Alert.alert(title, message);
}

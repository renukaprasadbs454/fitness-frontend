import "react-native-gesture-handler";
import "./global.css";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { SessionWatcher } from "./src/navigation/SessionWatcher";
import { getPublicWebPage } from "./src/public/publicRoutes";
import type { RootStackParamList } from "./src/types/navigation";

export default function App() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

  // Web only: "/", "/privacy-policy" and "/terms" are public informational pages
  // (no auth, no navigator). Every other path — and every native platform —
  // falls through to the authenticated app below, unchanged.
  const PublicWebPage = getPublicWebPage();
  if (PublicWebPage) {
    return <PublicWebPage />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <StatusBar style="light" />
        <AppNavigator />
        <SessionWatcher navigationRef={navigationRef} />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

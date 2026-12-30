import "react-native-gesture-handler";
import "./global.css";
import "./src/utils/nativewindInterop";
import { useEffect } from "react";
import { Alert, BackHandler } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { SessionWatcher } from "./src/navigation/SessionWatcher";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { getPublicWebPage } from "./src/public/publicRoutes";
import { setupNotificationResponseListener } from "./src/services/pushRegistration";
import type { MainTabParamList, RootStackParamList } from "./src/types/navigation";

export default function App() {
  // Web only: the public pages need no account and no navigator.
  const PublicWebPage = getPublicWebPage();
  return PublicWebPage ? <PublicWebPage /> : <FitNerveApp />;
}

function FitNerveApp() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

  useEffect(() => {
    const unsubscribeNotifications = setupNotificationResponseListener(navigationRef);
    return () => {
      unsubscribeNotifications();
    };
  }, [navigationRef]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!navigationRef.isReady()) return false;

      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
        return true;
      }

      if (navigationRef.getCurrentRoute()?.name === "MainTabs") {
        Alert.alert("Exit FitNerve?", "Do you want to close the app?", [
          { text: "Stay", style: "cancel" },
          { text: "Exit", style: "destructive", onPress: () => BackHandler.exitApp() }
        ]);
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [navigationRef]);

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <NavigationContainer ref={navigationRef}>
          <StatusBar style="light" />
          <AppNavigator />
          <SessionWatcher navigationRef={navigationRef} />
        </NavigationContainer>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

import "react-native-gesture-handler";
import "./global.css";
import "./src/utils/nativewindInterop";
import { useEffect } from "react";
import { Alert, BackHandler } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, useNavigationContainerRef, type NavigationState } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { SessionWatcher } from "./src/navigation/SessionWatcher";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { setupNotificationResponseListener } from "./src/services/pushRegistration";
import type { MainTabParamList, RootStackParamList } from "./src/types/navigation";

export default function App() {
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

      const state = navigationRef.getRootState();
      const currentRoute = state.routes[state.index];
      if (currentRoute?.name === "MainTabs") {
        const tabsState = currentRoute.state as NavigationState<MainTabParamList> | undefined;
        const activeTab = tabsState?.routes[tabsState.index]?.name;
        if (activeTab && activeTab !== "Home") {
          navigationRef.navigate("MainTabs", { screen: "Home" });
          return true;
        }

        Alert.alert("Exit FitNerve?", "Do you want to close the app?", [
          { text: "Stay", style: "cancel" },
          { text: "Exit", style: "destructive", onPress: () => BackHandler.exitApp() }
        ]);
        return true;
      }

      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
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

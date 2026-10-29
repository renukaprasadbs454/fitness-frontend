import "react-native-gesture-handler";
import "./global.css";
import "./src/utils/nativewindInterop";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { SessionWatcher } from "./src/navigation/SessionWatcher";
import type { RootStackParamList } from "./src/types/navigation";

export default function App() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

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

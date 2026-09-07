import { useEffect, useRef } from "react";
import type { NavigationContainerRefWithCurrent } from "@react-navigation/native";
import { useAppStore } from "@/store/appStore";
import type { RootStackParamList } from "@/types/navigation";

type Props = {
  navigationRef: NavigationContainerRefWithCurrent<RootStackParamList>;
};

/**
 * Watches for the session going from authenticated -> unauthenticated *during
 * an active session* (e.g. an expired/invalid token that httpClient's 401
 * handler couldn't silently refresh) and redirects to Login. Without this,
 * the store correctly clears itself but the user is left staring at a
 * screen that can no longer load any data, with no way back to Login short
 * of a manual app reload.
 */
export function SessionWatcher({ navigationRef }: Props) {
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated) {
      navigationRef.current?.reset({ index: 0, routes: [{ name: "Login" }] });
    }

    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated, navigationRef]);

  return null;
}


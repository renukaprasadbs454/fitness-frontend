import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import type { AuthSession } from "./auth.service";

const AUTH_SESSION_KEY = "fitnerve.auth.session";

async function readRawValue(key: string) {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(key) ?? null;
  }

  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeRawValue(key: string, value: string) {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(key, value);
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

async function deleteRawValue(key: string) {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(key);
    return;
  }

  await SecureStore.deleteItemAsync(key);
}

export async function loadAuthSession() {
  const rawValue = await readRawValue(AUTH_SESSION_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as AuthSession;
  } catch {
    return null;
  }
}

export async function saveAuthSession(session: AuthSession) {
  await writeRawValue(AUTH_SESSION_KEY, JSON.stringify(session));
}

export async function clearAuthSession() {
  await deleteRawValue(AUTH_SESSION_KEY);
}


import { Platform } from "react-native";
import type { HealthConnectStepRange, HealthConnectStepSummary, HealthConnectSyncResult } from "./healthConnect.service";

export type StepRange = HealthConnectStepRange;
export type StepSummary = HealthConnectStepSummary;
export type StepSyncResult = HealthConnectSyncResult;

/**
 * Platform facade for step data. Both providers are required lazily: the Health
 * Connect module is Android-only and the HealthKit module is iOS-only, so a
 * static import of either one throws on the other platform.
 */
export function syncStepSummary(
  options: { range?: StepRange; requestPermission?: boolean } = {}
): Promise<StepSyncResult> {
  if (Platform.OS === "ios") {
    return require("./healthKit.service").syncHealthKitStepSummary({ range: options.range });
  }

  if (Platform.OS === "android") {
    return require("./healthConnect.service").syncHealthConnectStepSummary(options);
  }

  return Promise.resolve({
    ok: false,
    reason: "unsupported",
    message: "Step syncing is only available on Android and iOS."
  });
}

/** Only Android can send the user somewhere to install the missing provider. */
export async function openHealthProviderSetup() {
  if (Platform.OS === "android") {
    await require("./healthConnect.service").openHealthConnectInstallPage();
  }
}

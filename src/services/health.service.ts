import { Platform } from "react-native";
import {
  openHealthConnectInstallPage,
  syncHealthConnectStepSummary,
  type HealthConnectStepDay,
  type HealthConnectStepRange,
  type HealthConnectStepSummary,
  type HealthConnectSyncResult
} from "./healthConnect.service";
import { syncHealthKitStepSummary } from "./healthKit.service";

export type StepRange = HealthConnectStepRange;
export type StepDay = HealthConnectStepDay;
export type StepSummary = HealthConnectStepSummary;
export type StepSyncResult = HealthConnectSyncResult;

/**
 * Platform facade for step data: Health Connect on Android, HealthKit on iOS.
 * Both providers guard their own native calls, so importing them here stays
 * safe on every platform.
 */
export function syncStepSummary(
  options: { range?: StepRange; requestPermission?: boolean } = {}
): Promise<StepSyncResult> {
  if (Platform.OS === "ios") {
    return syncHealthKitStepSummary(options);
  }

  if (Platform.OS === "android") {
    return syncHealthConnectStepSummary(options);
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
    await openHealthConnectInstallPage();
  }
}

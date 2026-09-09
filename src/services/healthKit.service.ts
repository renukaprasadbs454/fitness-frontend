import { Platform } from "react-native";
import type { DataType } from "@kayzmann/expo-healthkit";

export type HealthKitStepRange = "weekly" | "monthly";

export type HealthKitStepDay = {
  date: string;
  steps: number;
};

export type HealthKitStepSummary = {
  todaySteps: number;
  totalSteps: number;
  averageStepsPerDay: number;
  dailyBreakdown: HealthKitStepDay[];
};

export type HealthKitSyncResult =
  | { ok: true; summary: HealthKitStepSummary }
  | { ok: false; reason: "not_installed" | "permission_denied" | "unsupported" | "error"; message: string };

type HealthKitModule = typeof import("@kayzmann/expo-healthkit");

const STEP_READ_TYPES: DataType[] = ["Steps"];
const NO_WRITE_TYPES: DataType[] = [];

let healthKitModule: HealthKitModule | null | undefined;
let authorizationPromise: Promise<boolean> | null = null;

/** The native module throws at import time when it is not linked (Android, web, Expo Go). */
function loadHealthKit(): HealthKitModule | null {
  if (healthKitModule === undefined) {
    try {
      healthKitModule = require("@kayzmann/expo-healthkit") as HealthKitModule;
    } catch {
      healthKitModule = null;
    }
  }

  return healthKitModule;
}

function toLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfLocalDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Apple never reports read authorization back to the app, so the sheet is only
 * requested once per session. iOS shows it just for types the user has not
 * answered yet, and a denied read simply returns no samples.
 */
async function ensureAuthorization(healthKit: HealthKitModule) {
  if (!authorizationPromise) {
    authorizationPromise = healthKit
      .requestAuthorization(STEP_READ_TYPES, NO_WRITE_TYPES)
      .then(() => true)
      .catch(() => {
        authorizationPromise = null;
        return false;
      });
  }

  return authorizationPromise;
}

async function readStepTotals(healthKit: HealthKitModule, range: HealthKitStepRange) {
  const days = range === "weekly" ? 7 : 30;
  const now = new Date();
  const firstDay = startOfLocalDay(addDays(now, -(days - 1)));

  const dailyBreakdown = await Promise.all(
    Array.from({ length: days }, async (_unused, index) => {
      const dayStart = addDays(firstDay, index);
      const dayEnd = addDays(dayStart, 1);
      // getSteps runs an HKStatisticsQuery cumulative sum, so overlapping samples
      // from several devices are merged by HealthKit instead of being added up.
      const steps = await healthKit.getSteps(dayStart, dayEnd > now ? now : dayEnd);
      return {
        date: toLocalDateKey(dayStart),
        steps: Number.isFinite(steps) ? Math.max(0, Math.round(steps)) : 0
      } satisfies HealthKitStepDay;
    })
  );

  const totalSteps = dailyBreakdown.reduce((sum, day) => sum + day.steps, 0);

  return {
    todaySteps: dailyBreakdown[dailyBreakdown.length - 1]?.steps ?? 0,
    totalSteps,
    averageStepsPerDay: dailyBreakdown.length > 0 ? Math.round(totalSteps / dailyBreakdown.length) : 0,
    dailyBreakdown
  } satisfies HealthKitStepSummary;
}

export async function syncHealthKitStepSummary(
  options: { range?: HealthKitStepRange; requestPermission?: boolean } = {}
): Promise<HealthKitSyncResult> {
  if (Platform.OS !== "ios") {
    return { ok: false, reason: "unsupported", message: "Apple Health is only available on iOS." };
  }

  const healthKit = loadHealthKit();
  if (!healthKit) {
    return { ok: false, reason: "not_installed", message: "Apple Health is not available in this build." };
  }

  try {
    if (!healthKit.isAvailable()) {
      return { ok: false, reason: "unsupported", message: "Apple Health is not available on this device." };
    }

    // Silent refreshes never open the sheet; an unauthorized read just returns zero.
    if (options.requestPermission !== false || authorizationPromise) {
      const authorized = await ensureAuthorization(healthKit);
      if (!authorized) {
        return { ok: false, reason: "permission_denied", message: "Allow Apple Health access to sync your daily steps." };
      }
    }

    const summary = await readStepTotals(healthKit, options.range ?? "weekly");
    return { ok: true, summary };
  } catch {
    return { ok: false, reason: "error", message: "Unable to sync step data right now." };
  }
}

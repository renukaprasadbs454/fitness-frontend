import { Linking, Platform } from "react-native";
import {
  SdkAvailabilityStatus,
  aggregateGroupByPeriod,
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  readRecords,
  requestPermission,
  type AggregationGroupResult,
  type Permission,
  type ReadHealthDataHistoryPermission,
  type ReadRecordsOptions,
  type RecordResult,
  type RecordType,
  type BackgroundAccessPermission,
  type WriteExerciseRoutePermission
} from "react-native-health-connect";

export type HealthConnectStepRange = "weekly" | "monthly";

export type HealthConnectStepDay = {
  date: string;
  steps: number;
};

export type HealthConnectStepSummary = {
  todaySteps: number;
  totalSteps: number;
  averageStepsPerDay: number;
  dailyBreakdown: HealthConnectStepDay[];
};

export type HealthConnectDailyMetrics = {
  caloriesBurned: number;
  bmi: number | null;
  weightKg: number | null;
  heightMeters: number | null;
};

export type HealthConnectSyncResult =
  | { ok: true; summary: HealthConnectStepSummary }
  | { ok: false; reason: "not_installed" | "permission_denied" | "unsupported" | "error"; message: string };

const STEP_PERMISSION: Permission = { accessType: "read", recordType: "Steps" };

/** Optional extras: a missing grant here must never block the step sync. */
const METRIC_PERMISSIONS: Permission[] = [
  { accessType: "read", recordType: "ActiveCaloriesBurned" },
  { accessType: "read", recordType: "Weight" },
  { accessType: "read", recordType: "Height" }
];

const HEALTH_PERMISSIONS: Permission[] = [STEP_PERMISSION, ...METRIC_PERMISSIONS];

/** Weight and height are logged rarely, so look further back than today. */
const MEASUREMENT_LOOKBACK_DAYS = 30;

const HEALTH_CONNECT_PACKAGE_NAME = "com.google.android.apps.healthdata";
const HEALTH_CONNECT_INSTALL_URL = `market://details?id=${HEALTH_CONNECT_PACKAGE_NAME}`;
const HEALTH_CONNECT_WEB_INSTALL_URL = `https://play.google.com/store/apps/details?id=${HEALTH_CONNECT_PACKAGE_NAME}`;

let initializePromise: Promise<boolean> | null = null;
let hasRequestedMetricPermissions = false;

function isGrantedPermission(
  permissions: Array<Permission | WriteExerciseRoutePermission | ReadHealthDataHistoryPermission | BackgroundAccessPermission>,
  recordType: Permission["recordType"]
) {
  return permissions.some((permission) => permission.accessType === "read" && permission.recordType === recordType);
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

function getRangeWindow(range: HealthConnectStepRange) {
  const end = new Date();
  const days = range === "weekly" ? 7 : 30;
  const start = startOfLocalDay(addDays(end, -(days - 1)));
  return { start, end, days };
}

function fillDailyBreakdown(
  periodResults: Array<AggregationGroupResult<"Steps">>,
  start: Date,
  days: number
) {
  const stepsByDay = new Map<string, number>();

  periodResults.forEach(({ startTime, result }) => {
    stepsByDay.set(toLocalDateKey(new Date(startTime)), result.COUNT_TOTAL ?? 0);
  });

  const breakdown: HealthConnectStepDay[] = [];
  let cursor = new Date(start);

  for (let index = 0; index < days; index += 1) {
    const key = toLocalDateKey(cursor);
    breakdown.push({ date: key, steps: stepsByDay.get(key) ?? 0 });
    cursor = addDays(cursor, 1);
  }

  return breakdown;
}

async function initializeHealthConnect() {
  if (Platform.OS !== "android") {
    return false;
  }

  if (!initializePromise) {
    initializePromise = initialize()
      .then((initialized) => {
        if (!initialized) {
          initializePromise = null;
        }

        return initialized;
      })
      .catch(() => {
        initializePromise = null;
        return false;
      });
  }

  return initializePromise;
}

/**
 * Steps stay the only hard requirement. The metric permissions are requested
 * alongside them once per app session so existing users who already granted
 * Steps still get asked, without re-prompting on every screen focus.
 */
async function ensureStepPermission(canRequest: boolean) {
  const permissions = await getGrantedPermissions();
  const hasSteps = isGrantedPermission(permissions, "Steps");

  const needsRequest =
    !hasSteps ||
    (!hasRequestedMetricPermissions &&
      METRIC_PERMISSIONS.some((permission) => !isGrantedPermission(permissions, permission.recordType)));

  if (!needsRequest) {
    return true;
  }

  if (!canRequest) {
    return hasSteps;
  }

  hasRequestedMetricPermissions = true;
  const grantedPermissions = await requestPermission(HEALTH_PERMISSIONS);
  return isGrantedPermission(grantedPermissions, "Steps");
}

/** Reads records without letting a denied permission or empty result throw. */
async function safeReadRecords<T extends RecordType>(
  recordType: T,
  options: ReadRecordsOptions
): Promise<RecordResult<T>[]> {
  try {
    const { records } = await readRecords(recordType, options);
    return records;
  } catch {
    return [];
  }
}

async function readStepTotals(range: HealthConnectStepRange) {
  const { start, end, days } = getRangeWindow(range);

  const [todaySummary, periodSummary] = await Promise.all([
    aggregateRecord({
      recordType: "Steps",
      timeRangeFilter: {
        operator: "between",
        startTime: startOfLocalDay(new Date()).toISOString(),
        endTime: end.toISOString()
      }
    }),
    aggregateGroupByPeriod({
      recordType: "Steps",
      timeRangeFilter: {
        operator: "between",
        startTime: start.toISOString(),
        endTime: end.toISOString()
      },
      timeRangeSlicer: {
        period: "DAYS",
        length: 1
      }
    })
  ]);

  const dailyBreakdown = fillDailyBreakdown(periodSummary, start, days);
  const totalSteps = dailyBreakdown.reduce((sum, day) => sum + day.steps, 0);
  const averageStepsPerDay = dailyBreakdown.length > 0 ? Math.round(totalSteps / dailyBreakdown.length) : 0;

  return {
    todaySteps: todaySummary.COUNT_TOTAL ?? 0,
    totalSteps,
    averageStepsPerDay,
    dailyBreakdown
  } satisfies HealthConnectStepSummary;
}

/**
 * Today's active calories plus the latest weight/height, from which BMI is
 * derived. Every field degrades to 0/null when Health Connect has no data or
 * the matching permission was declined.
 */
export async function getHealthConnectDailyMetrics(): Promise<HealthConnectDailyMetrics> {
  const empty: HealthConnectDailyMetrics = { caloriesBurned: 0, bmi: null, weightKg: null, heightMeters: null };

  if (Platform.OS !== "android" || !(await initializeHealthConnect())) {
    return empty;
  }

  const now = new Date();
  const today = {
    operator: "between",
    startTime: startOfLocalDay(now).toISOString(),
    endTime: now.toISOString()
  } as const;
  const recent = {
    operator: "between",
    startTime: startOfLocalDay(addDays(now, -MEASUREMENT_LOOKBACK_DAYS)).toISOString(),
    endTime: now.toISOString()
  } as const;

  const [calorieRecords, weightRecords, heightRecords] = await Promise.all([
    safeReadRecords("ActiveCaloriesBurned", { timeRangeFilter: today }),
    safeReadRecords("Weight", { timeRangeFilter: recent, ascendingOrder: false }),
    safeReadRecords("Height", { timeRangeFilter: recent, ascendingOrder: false })
  ]);

  const caloriesBurned = calorieRecords.reduce((total, record) => total + (record.energy?.inKilocalories ?? 0), 0);
  const weightKg = weightRecords[0]?.weight?.inKilograms ?? null;
  const heightMeters = heightRecords[0]?.height?.inMeters ?? null;
  const bmi =
    weightKg !== null && heightMeters !== null && heightMeters > 0
      ? weightKg / (heightMeters * heightMeters)
      : null;

  return { caloriesBurned, bmi, weightKg, heightMeters };
}

export async function syncHealthConnectStepSummary(options: { range?: HealthConnectStepRange; requestPermission?: boolean } = {}): Promise<HealthConnectSyncResult> {
  if (Platform.OS !== "android") {
    return { ok: false, reason: "unsupported", message: "Health Connect is only available on Android." };
  }

  try {
    const sdkStatus = await getSdkStatus();

    if (sdkStatus !== SdkAvailabilityStatus.SDK_AVAILABLE) {
      return { ok: false, reason: "not_installed", message: "Health Connect is not installed." };
    }

    const initialized = await initializeHealthConnect();
    if (!initialized) {
      return { ok: false, reason: "not_installed", message: "Health Connect is not installed." };
    }

    const hasPermission = await ensureStepPermission(options.requestPermission !== false);
    if (!hasPermission) {
      return { ok: false, reason: "permission_denied", message: "Allow Health Connect access to sync your daily steps." };
    }

    const summary = await readStepTotals(options.range ?? "weekly");
    return { ok: true, summary };
  } catch {
    return { ok: false, reason: "error", message: "Unable to sync step data right now." };
  }
}

export async function openHealthConnectInstallPage() {
  try {
    await Linking.openURL(HEALTH_CONNECT_INSTALL_URL);
  } catch {
    await Linking.openURL(HEALTH_CONNECT_WEB_INSTALL_URL);
  }
}

import { Linking, Platform } from "react-native";
import {
  SdkAvailabilityStatus,
  aggregateGroupByPeriod,
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  requestPermission,
  type AggregationGroupResult,
  type Permission,
  type ReadHealthDataHistoryPermission,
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

export type HealthConnectSyncResult =
  | { ok: true; summary: HealthConnectStepSummary }
  | { ok: false; reason: "not_installed" | "permission_denied" | "unsupported" | "error"; message: string };

const STEP_PERMISSION: Permission = { accessType: "read", recordType: "Steps" };
const HEALTH_CONNECT_PACKAGE_NAME = "com.google.android.apps.healthdata";
const HEALTH_CONNECT_INSTALL_URL = `market://details?id=${HEALTH_CONNECT_PACKAGE_NAME}`;
const HEALTH_CONNECT_WEB_INSTALL_URL = `https://play.google.com/store/apps/details?id=${HEALTH_CONNECT_PACKAGE_NAME}`;

let initializePromise: Promise<boolean> | null = null;

function isGrantedStepPermission(
  permissions: Array<Permission | WriteExerciseRoutePermission | ReadHealthDataHistoryPermission | BackgroundAccessPermission>
) {
  return permissions.some((permission) => permission.accessType === "read" && permission.recordType === "Steps");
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

async function hasStepPermission() {
  const permissions = await getGrantedPermissions();
  return isGrantedStepPermission(permissions);
}

async function requestStepPermission() {
  const grantedPermissions = await requestPermission([STEP_PERMISSION]);
  return isGrantedStepPermission(grantedPermissions);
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

    const hasPermission = await hasStepPermission();
    if (!hasPermission) {
      if (options.requestPermission === false) {
        return { ok: false, reason: "permission_denied", message: "Allow Health Connect access to sync your daily steps." };
      }

      const granted = await requestStepPermission();
      if (!granted) {
        return { ok: false, reason: "permission_denied", message: "Allow Health Connect access to sync your daily steps." };
      }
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

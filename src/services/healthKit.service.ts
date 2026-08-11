import { Platform } from "react-native";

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
  | {
      ok: false;
      reason:
        | "not_installed"
        | "permission_denied"
        | "unsupported"
        | "error";
      message: string;
    };

const STEP_DATA_TYPE = "Steps";

let authorizationPromise: Promise<void> | null = null;

async function getHealthKit() {
  if (Platform.OS !== "ios") {
    return null;
  }

  const module = await import("@kayzmann/expo-healthkit");
  return module;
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

function getRangeWindow(range: HealthKitStepRange) {
  const end = new Date();
  const days = range === "weekly" ? 7 : 30;

  const start = startOfLocalDay(addDays(end, -(days - 1)));

  return { start, end, days };
}

async function requestStepPermission() {
  const ExpoHealthKit = await getHealthKit();

  if (!ExpoHealthKit) {
    throw new Error("HealthKit is only available on iOS.");
  }

  if (!authorizationPromise) {
    authorizationPromise = ExpoHealthKit.requestAuthorization(
      [STEP_DATA_TYPE],
      []
    ).catch((error) => {
      authorizationPromise = null;
      throw error;
    });
  }

  await authorizationPromise;
}

async function readTodaySteps() {
  const ExpoHealthKit = await getHealthKit();

  if (!ExpoHealthKit) {
    throw new Error("HealthKit is only available on iOS.");
  }

  const start = startOfLocalDay(new Date());
  const end = new Date();

  const steps = await ExpoHealthKit.getSteps(start, end);

  return Math.round(steps);
}

async function readStepsForDay(date: Date) {
  const ExpoHealthKit = await getHealthKit();

  if (!ExpoHealthKit) {
    throw new Error("HealthKit is only available on iOS.");
  }

  const start = startOfLocalDay(date);
  const end = addDays(start, 1);

  const steps = await ExpoHealthKit.getSteps(start, end);

  return {
    date: toLocalDateKey(start),
    steps: Math.round(steps),
  };
}

async function readStepTotals(range: HealthKitStepRange) {
  const { start, days } = getRangeWindow(range);

  const todaySteps = await readTodaySteps();

  const dates: Date[] = [];
  let cursor = new Date(start);

  for (let index = 0; index < days; index += 1) {
    dates.push(new Date(cursor));
    cursor = addDays(cursor, 1);
  }

  const dailyBreakdown = await Promise.all(
    dates.map((date) => readStepsForDay(date))
  );

  const totalSteps = dailyBreakdown.reduce(
    (sum, day) => sum + day.steps,
    0
  );

  const averageStepsPerDay =
    dailyBreakdown.length > 0
      ? Math.round(totalSteps / dailyBreakdown.length)
      : 0;

  return {
    todaySteps,
    totalSteps,
    averageStepsPerDay,
    dailyBreakdown,
  } satisfies HealthKitStepSummary;
}

export async function syncHealthKitStepSummary(
  options: {
    range?: HealthKitStepRange;
    requestPermission?: boolean;
  } = {}
): Promise<HealthKitSyncResult> {
  if (Platform.OS !== "ios") {
    return {
      ok: false,
      reason: "unsupported",
      message: "HealthKit is only available on iOS.",
    };
  }

  try {
    const ExpoHealthKit = await getHealthKit();

    if (!ExpoHealthKit) {
      return {
        ok: false,
        reason: "not_installed",
        message: "HealthKit is not available on this device.",
      };
    }

    const available = ExpoHealthKit.isAvailable();

    if (!available) {
      return {
        ok: false,
        reason: "not_installed",
        message: "HealthKit is not available on this device.",
      };
    }

    if (options.requestPermission !== false) {
      await requestStepPermission();
    }

    const summary = await readStepTotals(
      options.range ?? "weekly"
    );

    return {
      ok: true,
      summary,
    };
  } catch (error) {
    console.error("HealthKit sync error:", error);

    return {
      ok: false,
      reason: "error",
      message: "Unable to sync step data right now.",
    };
  }
}
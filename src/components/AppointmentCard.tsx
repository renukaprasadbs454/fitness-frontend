import { Text, View, Pressable } from "react-native";
import MaterialCommunityIcons from "@/components/Icon";

type Props = {
  title: string;
  coach: string;
  sessionType?: string;
  date: string;
  time?: string;
  duration?: number;
  status: string;
  synced?: boolean;
  /** Join link for the session, if one has been added. */
  meetingLink?: string | null;
  /** Opens meetingLink; pass it only while the session is upcoming. */
  onJoin?: () => void;
  /** Upcoming session with no link yet: tell the client one is coming. */
  awaitingLink?: boolean;
  /** Coach-only: add, change or generate the meeting link. */
  onManageLink?: () => void;
  /** Opens the chat with the other person on this session. */
  onChat?: () => void;
  /** Coach-only: accept a pending request (a Meet link is created when Google is connected). */
  onConfirm?: () => void;
  /** Coach-only: mark a session that has taken place as completed. */
  onComplete?: () => void;
  onReschedule?: () => void;
  onCancel?: () => void;
  onModify?: () => void;
  onDelete?: () => void;
};

const STATUS_STYLES: Record<
  string,
  { bg: string; fg: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string }
> = {
  PENDING: { bg: "#FEF3C7", fg: "#B45309", icon: "clock-outline", label: "Pending" },
  CONFIRMED: { bg: "#DBEAFE", fg: "#1D4ED8", icon: "check-circle-outline", label: "Confirmed" },
  COMPLETED: { bg: "#DCFCE7", fg: "#15803D", icon: "check-decagram", label: "Completed" },
  CANCELLED: { bg: "#FEE2E2", fg: "#B91C1C", icon: "close-circle-outline", label: "Cancelled" },
  // Derived on the client: the time has passed but the session was never completed.
  EXPIRED: { bg: "#F1F5F9", fg: "#64748B", icon: "clock-outline", label: "Expired" },
  MISSED: { bg: "#FFEDD5", fg: "#C2410C", icon: "alert-circle-outline", label: "Missed" }
};

function InfoChip({ icon, label }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string }) {
  return (
    <View className="flex-row items-center rounded-full bg-slate-100 px-3.5 py-2">
      <MaterialCommunityIcons name={icon} size={14} color="#475569" />
      <Text className="ml-1.5 text-xs font-medium text-slate-600">{label}</Text>
    </View>
  );
}

export function AppointmentCard({
  title,
  coach,
  sessionType,
  date,
  time,
  duration,
  status,
  synced = false,
  meetingLink,
  onJoin,
  awaitingLink = false,
  onManageLink,
  onChat,
  onConfirm,
  onComplete,
  onReschedule,
  onCancel,
  onModify,
  onDelete
}: Props) {
  const statusStyle = STATUS_STYLES[status] ?? { bg: "#F1F5F9", fg: "#475569", icon: "information-outline" as const, label: status };
  const hasActions = Boolean(onConfirm || onComplete || onReschedule || onCancel || onModify || onDelete);

  return (
    <View className="mb-5 rounded-[28px] border border-white/80 bg-white p-6 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-center">
        <View className="mr-4 h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: `${statusStyle.fg}18` }}>
          <MaterialCommunityIcons name="account-tie" size={26} color={statusStyle.fg} />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold leading-5 text-text" numberOfLines={2}>
            {title}
          </Text>
          <Text className="mt-1.5 text-sm text-muted" numberOfLines={1}>
            {coach}
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row flex-wrap items-center gap-2">
        <View className="flex-row items-center rounded-full px-3.5 py-2" style={{ backgroundColor: statusStyle.bg }}>
          <MaterialCommunityIcons name={statusStyle.icon} size={13} color={statusStyle.fg} />
          <Text className="ml-1.5 text-xs font-semibold uppercase tracking-[0.5px]" style={{ color: statusStyle.fg }}>
            {statusStyle.label}
          </Text>
        </View>
        {sessionType ? (
          <View className="rounded-full bg-slate-100 px-3.5 py-2">
            <Text className="text-xs font-medium text-slate-600">{sessionType}</Text>
          </View>
        ) : null}
      </View>

      <View className="mt-3 flex-row flex-wrap gap-2">
        <InfoChip icon="calendar-blank-outline" label={date} />
        {time ? <InfoChip icon="clock-time-four-outline" label={time} /> : null}
        {duration ? <InfoChip icon="timer-sand" label={`${duration} mins`} /> : null}
      </View>

      {synced ? (
        <View className="mt-3 flex-row items-center">
          <MaterialCommunityIcons name="google" size={13} color="#059669" />
          <Text className="ml-1.5 text-xs font-semibold text-emerald-700">Synced to Google Calendar</Text>
        </View>
      ) : null}

      {onJoin && meetingLink ? (
        <Pressable
          onPress={onJoin}
          accessibilityRole="link"
          accessibilityLabel="Join meeting"
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          className="mt-4 flex-row items-center justify-center rounded-2xl bg-emerald-600 px-4 py-3.5"
        >
          <MaterialCommunityIcons name="video-outline" size={18} color="#FFFFFF" />
          <Text className="ml-2 text-sm font-bold text-white">Join meeting</Text>
          <MaterialCommunityIcons name="open-in-new" size={14} color="#FFFFFF" style={{ marginLeft: 6 }} />
        </Pressable>
      ) : null}
      {awaitingLink && !meetingLink && (status === "CONFIRMED" || status === "PENDING") ? (
        <View className="mt-4 flex-row items-center rounded-2xl bg-slate-50 px-4 py-3">
          <MaterialCommunityIcons name="video-outline" size={16} color="#64748B" />
          <Text className="ml-2 flex-1 text-xs text-slate-500">
            {status === "PENDING"
              ? "Your meeting link will appear here once your coach confirms the session."
              : "Your coach will add the meeting link before the session."}
          </Text>
        </View>
      ) : null}
      {onChat ? (
        <Pressable
          onPress={onChat}
          accessibilityRole="button"
          accessibilityLabel={`Chat with ${coach}`}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="mt-3 flex-row items-center justify-center rounded-2xl bg-slate-100 px-4 py-3"
        >
          <MaterialCommunityIcons name="chat-processing-outline" size={16} color="#334155" />
          <Text className="ml-2 text-sm font-semibold text-slate-700" numberOfLines={1}>{`Chat with ${coach}`}</Text>
        </Pressable>
      ) : null}
      {onManageLink ? (
        <Pressable
          onPress={onManageLink}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="mt-3 flex-row items-center justify-center rounded-2xl border border-primary/30 bg-blue-50 px-4 py-3"
        >
          <MaterialCommunityIcons name="video-outline" size={16} color="#1D4ED8" />
          <Text className="ml-2 text-sm font-semibold text-primary">{meetingLink ? "Change meeting link" : "Add meeting link"}</Text>
        </Pressable>
      ) : null}

      {hasActions ? (
        <View className="mt-5 flex-row flex-wrap gap-3 border-t border-border pt-5">
          {onConfirm ? (
            <Pressable
              onPress={onConfirm}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-emerald-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="calendar-check-outline" size={16} color="#047857" />
              <Text className="ml-1.5 text-sm font-semibold text-emerald-700">Confirm</Text>
            </Pressable>
          ) : null}
          {onComplete ? (
            <Pressable
              onPress={onComplete}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-emerald-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="check-decagram" size={16} color="#047857" />
              <Text className="ml-1.5 text-sm font-semibold text-emerald-700">Mark completed</Text>
            </Pressable>
          ) : null}
          {onReschedule ? (
            <Pressable
              onPress={onReschedule}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-blue-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="calendar-refresh-outline" size={16} color="#1D4ED8" />
              <Text className="ml-1.5 text-sm font-semibold text-primary">Reschedule</Text>
            </Pressable>
          ) : null}
          {onCancel ? (
            <Pressable
              onPress={onCancel}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-red-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="close-circle-outline" size={16} color="#DC2626" />
              <Text className="ml-1.5 text-sm font-semibold text-red-600">Cancel</Text>
            </Pressable>
          ) : null}
          {onModify ? (
            <Pressable
              onPress={onModify}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-blue-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="pencil-outline" size={16} color="#1D4ED8" />
              <Text className="ml-1.5 text-sm font-semibold text-primary">Modify</Text>
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable
              onPress={onDelete}
              hitSlop={4}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="min-h-[46px] min-w-[44%] flex-1 flex-row items-center justify-center rounded-2xl bg-red-50 px-3 py-3"
            >
              <MaterialCommunityIcons name="trash-can-outline" size={16} color="#DC2626" />
              <Text className="ml-1.5 text-sm font-semibold text-red-600">Delete</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

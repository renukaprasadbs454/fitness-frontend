import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Image, type ImageContentFit } from "expo-image";
import MaterialCommunityIcons, { type IconName } from "@/components/Icon";

type Props = {
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  className?: string;
  contentFit?: ImageContentFit;
  /** Shown when there is no image, and (smaller) when loading fails. */
  fallbackIcon?: IconName;
  fallbackColor?: string;
  /** Hide the spinner/error text — for small avatars. */
  compact?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/**
 * Remote image with a loading state, an error fallback with tap-to-retry, and
 * an optional press handler (e.g. to open a full-screen preview). Sizing comes
 * from `style`/`className` on the outer element; the image always fills it.
 */
export function RemoteImage({
  uri,
  style,
  className,
  contentFit = "cover",
  fallbackIcon = "image-outline",
  fallbackColor = "#94A3B8",
  compact = false,
  onPress,
  accessibilityLabel
}: Props) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(uri ? "loading" : "error");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setStatus(uri ? "loading" : "error");
    setAttempt(0);
  }, [uri]);

  const failed = !uri || status === "error";
  const frameClass = `items-center justify-center overflow-hidden ${/(^|\s)bg-/.test(className ?? "") ? "" : "bg-slate-100"} ${className ?? ""}`;

  const content = (
    <>
      {uri && status !== "error" ? (
        <Image
          key={`${uri}#${attempt}`}
          source={{ uri }}
          recyclingKey={uri}
          cachePolicy="memory-disk"
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit={contentFit}
          transition={150}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          accessibilityLabel={accessibilityLabel}
        />
      ) : null}

      {status === "loading" && !compact ? <ActivityIndicator color="#2563EB" /> : null}

      {failed ? (
        <Pressable
          disabled={!uri}
          onPress={() => {
            setStatus("loading");
            setAttempt((n) => n + 1);
          }}
          className="items-center justify-center"
        >
          <MaterialCommunityIcons name={uri ? "image-off-outline" : fallbackIcon} size={compact ? 16 : 24} color={fallbackColor} />
          {uri && !compact ? <Text className="mt-1 text-xs text-slate-500">Couldn't load · Tap to retry</Text> : null}
        </Pressable>
      ) : null}
    </>
  );

  // The pressable itself is the sized frame. Wrapping a sized View in an unsized Pressable
  // made percentage sizes resolve to 0 on Android, so tappable photos rendered blank.
  if (onPress && !failed) {
    return (
      <Pressable onPress={onPress} accessibilityRole="imagebutton" accessibilityLabel={accessibilityLabel} style={style} className={frameClass}>
        {content}
      </Pressable>
    );
  }
  return (
    <View style={style} className={frameClass}>
      {content}
    </View>
  );
}

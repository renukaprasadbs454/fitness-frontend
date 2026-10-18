import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { notify } from "@/utils/alerts";

/** A picked photo, ready to upload: a real MIME type and a clean file name on every platform. */
export type PickedImage = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  width?: number;
  height?: number;
};

// Matches the backend's default MAX_UPLOAD_SIZE_MB.
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heic"
};

function normalizeMime(mime?: string | null) {
  if (!mime) return undefined;
  const lower = mime.toLowerCase();
  if (lower === "image/jpg" || lower === "image/pjpeg") return "image/jpeg";
  return EXT_BY_MIME[lower] ? lower : undefined;
}

// On web the picker hands back data:/blob: URIs, so the type can't come from a file extension.
function mimeFromUri(uri: string) {
  const dataMatch = /^data:([^;,]+)/i.exec(uri);
  if (dataMatch) return normalizeMime(dataMatch[1]);
  const ext = /\.([a-z0-9]+)(?:\?|#|$)/i.exec(uri)?.[1]?.toLowerCase();
  if (!ext) return undefined;
  return normalizeMime(ext === "jpg" ? "image/jpeg" : `image/${ext}`);
}

type PickOptions = {
  /** Crop to this aspect ratio. Omit to send the photo as-is. */
  aspect?: [number, number];
};

export async function pickImage({ aspect }: PickOptions = {}): Promise<PickedImage | null> {
  // Only iOS needs an up-front library permission. Android uses the system photo picker
  // (no permission) and the web uses a file dialog; asking anyway can fail on Android 13+
  // where the legacy storage permission no longer exists.
  if (Platform.OS === "ios") {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      notify("Permission needed", "Please allow photo library access to continue.");
      return null;
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: Boolean(aspect),
    aspect,
    // Re-encodes as JPEG at a size that uploads quickly; also turns iOS HEIC
    // photos (which browsers and many Android devices can't show) into JPEG.
    quality: 0.7,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const mimeType = normalizeMime(asset.mimeType) ?? mimeFromUri(asset.uri) ?? "image/jpeg";
  const size = asset.fileSize ?? asset.file?.size;

  if (size && size > MAX_IMAGE_BYTES) {
    notify("Photo too large", "Please choose a photo smaller than 5 MB.");
    return null;
  }

  return {
    uri: asset.uri,
    name: `photo-${Date.now()}.${EXT_BY_MIME[mimeType] ?? "jpg"}`,
    mimeType,
    size,
    width: asset.width,
    height: asset.height
  };
}

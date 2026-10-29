import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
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

// Longest edge sent to the server. Plenty for profile and progress photos, and it keeps
// uploads small and fast on mobile data (a phone photo is often 4000px or more).
const MAX_EDGE = 1600;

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

/** Scales the photo down to MAX_EDGE (never up) and re-encodes it as JPEG. */
async function shrinkToJpeg(asset: ImagePicker.ImagePickerAsset) {
  const context = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width || 0, asset.height || 0);
  if (longest > MAX_EDGE) {
    context.resize(asset.width >= asset.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  }
  const rendered = await context.renderAsync();
  return rendered.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
}

export async function pickImage(): Promise<PickedImage | null> {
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

  // No built-in crop step: on Android 15+ the cropper's confirm button sits under the status
  // bar and can't be tapped, so every pick was silently cancelled. Screens show the photo with
  // contentFit="cover", which crops the preview to its frame instead.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    // Turns iOS HEIC photos (which browsers and many Android devices can't show) into JPEG.
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];

  try {
    const shrunk = await shrinkToJpeg(asset);
    return { uri: shrunk.uri, name: `photo-${Date.now()}.jpg`, mimeType: "image/jpeg", width: shrunk.width, height: shrunk.height };
  } catch {
    // Resizing is an optimisation; if it fails, send the original if it fits.
  }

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

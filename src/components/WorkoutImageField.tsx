import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { InputField } from "@/components/InputField";
import { resolveMediaUrl } from "@/services/apiClient";
import { authedUpload } from "@/services/httpClient";
import { pickImage } from "@/utils/imagePicker";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploading: (change: number) => void;
  disabled?: boolean;
};

export function WorkoutImageField({ label, value, onChange, onUploading, disabled }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [enteringUrl, setEnteringUrl] = useState(false);
  const isUpload = value.startsWith("/api/v1/workouts/images/");
  const preview = isUpload ? resolveMediaUrl(value) : undefined;

  async function upload() {
    setUploading(true);
    setError("");
    onUploading(1);
    try {
      const file = await pickImage();
      if (!file) return;
      const response = await authedUpload<{ data: { imageUrl: string } }>({
        path: "/workouts/images/private", file
      });
      onChange(response.data.imageUrl);
      setEnteringUrl(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload the image.");
    } finally {
      setUploading(false);
      onUploading(-1);
    }
  }

  return (
    <View className="mb-3">
      {isUpload && !enteringUrl ? (
        <View className="mb-2 gap-1">
          <Text className="font-semibold text-text">{label}</Text>
          {preview ? <Image source={{ uri: preview }} className="h-24 w-24 rounded-xl" resizeMode="cover" accessibilityLabel={label} /> : null}
        </View>
      ) : (
        <InputField label={`${label} URL`} placeholder="https://…" value={isUpload ? "" : value}
          onChangeText={onChange} editable={!uploading && !disabled} autoCapitalize="none" keyboardType="url" />
      )}
      <View className="flex-row flex-wrap gap-3">
        <Pressable onPress={upload} disabled={uploading || disabled}>
          <Text className="font-semibold text-primary">{uploading ? "Uploading…" : "Upload image"}</Text>
        </Pressable>
        {isUpload && !enteringUrl ? <Pressable disabled={uploading || disabled} onPress={() => setEnteringUrl(true)}>
          <Text className="font-semibold text-primary">Use URL</Text>
        </Pressable> : null}
        {value ? <Pressable disabled={uploading || disabled} onPress={() => { onChange(""); setEnteringUrl(false); }}>
          <Text className="font-semibold text-muted">Remove image</Text>
        </Pressable> : null}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" className="text-sm text-orange-600">{error}</Text> : null}
    </View>
  );
}

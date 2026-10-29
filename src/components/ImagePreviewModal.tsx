import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@/components/Icon";
import { RemoteImage } from "@/components/RemoteImage";

type Props = {
  uri?: string | null;
  visible: boolean;
  onClose: () => void;
};

/** Full-screen photo viewer; tap anywhere or the close button to dismiss. */
export function ImagePreviewModal({ uri, visible, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} className="flex-1 items-center justify-center bg-black/95">
        <View style={{ width: "100%", height: "80%" }}>
          <RemoteImage uri={uri} contentFit="contain" style={{ width: "100%", height: "100%" }} className="bg-transparent" />
        </View>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityLabel="Close preview"
          style={{ position: "absolute", top: insets.top + 12, right: 16 }}
          className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
        >
          <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

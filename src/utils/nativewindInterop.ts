import { cssInterop, remapProps } from "nativewind";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Animated, SectionList } from "react-native";

// NativeWind v4 only teaches `className` to React Native's own components
// (View, Text, react-native's Image, ...) plus SafeAreaView — see
// react-native-css-interop/dist/runtime/components.js for the full list.
// Its JSX wrapper looks each component type up in that registry and, when a
// component is missing, renders it untouched: `className` is then passed
// through as a prop the component doesn't understand and is silently dropped.
//
// expo-image's <Image> is one of those unregistered components, so
// `className="h-full w-full"` produced a 0x0 (invisible) image on Android and
// iOS while still working on web, where the class name reaches the DOM and
// NativeWind's generated CSS applies regardless of this registry.
//
// Registering it here once fixes every `<Image className=...>` in the app
// (profile avatars, chat images, transformation photos, content covers).
cssInterop(Image, { className: "style" });

// SectionList is missing from that registry too (FlatList and VirtualizedList are
// there), so the Appointments list lost its background, side gutters and bottom
// padding on every platform. Map it the same way NativeWind maps FlatList.
remapProps(SectionList, {
  className: "style",
  contentContainerClassName: "contentContainerStyle"
});

// Same story for expo-linear-gradient and React Native's Animated.View: on the web the
// class name reaches the DOM so they looked right, but in the APK the Home hero card,
// splash screen, chat header, auth backgrounds and onboarding dots lost their layout,
// padding and rounded corners.
cssInterop(LinearGradient, { className: "style" });
cssInterop(Animated.View, { className: "style" });

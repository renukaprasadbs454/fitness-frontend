import { cssInterop } from "nativewind";
import { Image } from "expo-image";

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

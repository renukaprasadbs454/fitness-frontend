# Fit Nerve

Fit Nerve is an Expo-powered React Native experience that uses `nativewind`, `zustand`, and the Expo navigation stack to deliver a cross-platform fitness companion for users and coaches. It talks to the [FitNerve backend](../fitness-backend-final-phase%203) over REST and Socket.IO.

## Getting started

1. Install the dependencies:
   ```bash
   npm install
   ```
2. Point the app at your backend by setting `EXPO_PUBLIC_API_BASE_URL` in `.env` (e.g. `http://localhost:4000/api/v1`).
3. Run the development server:
   ```bash
   npm run start
   ```
4. Launch on a specific platform once the packager is running:
   - `npm run android`
   - `npm run ios`
   - `npm run web`

## Project structure

- `App.tsx` — entry point handled by Expo.
- `src/screens/` — one component per app screen (auth, dashboard, workouts, appointments, chat, profile, etc.).
- `src/components/` — shared, reusable UI building blocks.
- `src/navigation/` — React Navigation stack/tab configuration.
- `src/services/` — REST API clients (`apiClient.ts`, `httpClient.ts`) plus one service module per backend domain (auth, user, appointment, workout, chat, media, ...).
- `src/store/` — Zustand global state (`appStore.ts` holds auth session, derived profile, onboarding state).
- `src/theme/`, `src/constants/` — design tokens, gradients, and shared constant lists.
- `src/types/` — shared TypeScript types (e.g. navigation param lists).
- `src/utils/` — cross-cutting helpers (alerts, responsive layout, image picking).
- `src/mocks/` — local fixture data used before an endpoint is wired to the real backend.
- `src/components/Icon.tsx` — icon component used app-wide; maps MDI-style names (`"chevron-left"`, `"dumbbell"`, ...) to `lucide-react-native` SVG icons. Add new names to its `ICON_MAP` rather than importing `@expo/vector-icons` directly — the map keeps every call site type-checked against the names it actually supports.
- `assets/`, `images/` — app logo, splash artwork, and workout category images bundled into the app.
- `global.css` + `tailwind.config.js` — global styling powered by NativeWind/TailwindCSS.

## Notes

- The project uses Metro overrides defined in `package.json` to pin compatible metro packages.
- Icons are SVG-based (`lucide-react-native`), not a bundled font — this was a deliberate switch away from `@expo/vector-icons`' `MaterialCommunityIcons.ttf`, which rendered fine in dev but came up blank in EAS-built APKs regardless of runtime (`useFonts`) or static (`expo-font` config plugin) font loading.
- Keep `.expo`, `dist`, `dist_check`, and `node_modules` out of source control (covered by `.gitignore`).
- Never commit `.env` — it holds the backend base URL and any device-specific overrides.

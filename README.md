# Fit Nerve

Fit Nerve is an Expo-powered React Native experience that uses `nativewind`, `zustand`, and the Expo navigation stack to deliver a cross-platform fitness companion for users and coaches. It talks to the [FitNerve backend](../BACKEND) over REST and Socket.IO.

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

## Environment variables

`EXPO_PUBLIC_*` values are inlined into the bundle when Expo starts, so restart with `npx expo start --web --clear` after changing them. Never commit `.env`.

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Backend base URL, e.g. `http://localhost:4000/api/v1` for local, or the deployed API. A phone needs your PC's LAN IP, not `localhost`. |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `_IOS_`, `_WEB_` | Google OAuth client IDs. The Google Calendar flow currently fetches IDs from the backend, so these are kept for consistency. |
| `EXPO_TOKEN` | Only for non-interactive EAS/CI runs. Use a token from the Expo account that owns the project. |

Cloud builds (EAS) and web deploys (Vercel) do **not** read your local `.env`. Set the same variables there:
- EAS: `npx eas env:create --environment preview --name EXPO_PUBLIC_API_BASE_URL --value "<url>" --visibility plaintext`
- Vercel: Project Settings → Environment Variables (`EXPO_PUBLIC_API_BASE_URL` is the one that matters).

## Web and APK parity

The web build and the Android APK come from this one codebase, so every screen must work on both. Wide screens (web, tablets) lay session cards out in columns; phones use one column. Date/time pickers are plain chips with no native picker dependency, so they behave the same everywhere. Backend changes are not in the APK: rebuild it after pulling app changes.

## Sessions and meeting links

- **Clients** see each upcoming session with a **Join meeting** button once a link exists, and can reschedule inside the coach's open hours.
- **Coaches** (Appointments tab) add, paste or generate a link per session, confirm requests, mark sessions completed, reschedule, and use **Schedule Session** (Home quick action or Appointments) to book a single or weekly series for a client.
- Code: `src/screens/AppointmentsScreen.tsx`, `ScheduleSessionScreen.tsx`, `src/components/AppointmentCard.tsx`, `SessionDateTimePicker.tsx`, `src/services/appointment.service.ts`.

## Google Calendar

The Connect button on the Appointments screen runs Google's authorization in the browser (code + PKCE) and sends the result to the backend, which stores the tokens. No Google token reaches the app.
- Android/iOS return to the app through the `com.fitnerve.app:/oauthredirect` scheme (registered via `scheme` in `app.json`). Changing schemes needs a new native build.
- Web returns to the site's own origin, which must be registered on the Google **Web** client.
- Backend and Google Cloud setup: see the backend README.

## Health Connect (Android only)

Steps sync from Android Health Connect; the browser and iOS cannot read it. The permissions (`READ_STEPS`, `READ_ACTIVE_CALORIES_BURNED`, `READ_WEIGHT`, `READ_HEIGHT`) are declared in `app.json` under `android.permissions`, because EAS regenerates `android/` from that file. Users grant access from the Health Connect prompt when tapping **Sync**.

## Builds and deployment

- **Android APK:** `npx eas build --platform android --profile preview`. The `eas-build` GitHub Action in the monorepo does this on pushes touching `FRONTEND/`, using an `EXPO_TOKEN` repository secret.
- **Expo account:** the project is linked to an EAS project via `extra.eas.projectId` and `owner` in `app.json`. Switching accounts means re-running `npx eas init` and re-creating the EAS env vars.
- **Public web pages:** `/privacy-policy`, `/terms` and `/delete-account` open without signing in (`src/public/publicRoutes.ts`). Both stores ask for the privacy policy link, and Google Play also asks for the account deletion link.
- **Icons:** `icon.png` (stores and iPhone, square with no transparency), `adaptive-icon.png` (Android, inside the safe zone) and `notification-icon.png` (Android status bar, white on transparent) are all in `assets/images/`.
- **Web:** `vercel.json` runs `npx expo export -p web` and serves `dist`. Do not delete it, since Vercel depends on it.

## Project structure

- `App.tsx` — entry point handled by Expo.
- `src/screens/` — one component per app screen (auth, dashboard, workouts, appointments, chat, profile, etc.).
- `src/components/` — shared, reusable UI building blocks.
- `src/navigation/` — React Navigation stack/tab configuration.
- `src/services/` — REST API clients (`apiClient.ts`, `httpClient.ts`) plus one service module per backend domain (auth, user, appointment, workout, chat, media, ...).
- `src/store/` — Zustand global state (`appStore.ts` holds auth session, derived profile, onboarding state).
- `src/theme/`, `src/constants/` — design tokens, gradients, and shared constant lists.
- `src/types/` — shared TypeScript types (e.g. navigation param lists).
- `src/utils/` — cross-cutting helpers (alerts, responsive layout, image picking). `nativewindInterop.ts` registers components NativeWind doesn't style by default (`expo-image`, `SectionList`); register any new unstyled list/image component there or its `className` is silently ignored on devices.
- `src/mocks/` — local fixture data used before an endpoint is wired to the real backend.
- `src/components/Icon.tsx` — icon component used app-wide; maps MDI-style names (`"chevron-left"`, `"dumbbell"`, ...) to `lucide-react-native` SVG icons. Add new names to its `ICON_MAP` rather than importing `@expo/vector-icons` directly — the map keeps every call site type-checked against the names it actually supports.
- `assets/`, `images/` — app logo, splash artwork, and workout category images bundled into the app.
- `global.css` + `tailwind.config.js` — global styling powered by NativeWind/TailwindCSS.

## Notes

- The project uses Metro overrides defined in `package.json` to pin compatible metro packages.
- Icons are SVG-based (`lucide-react-native`), not a bundled font — this was a deliberate switch away from `@expo/vector-icons`' `MaterialCommunityIcons.ttf`, which rendered fine in dev but came up blank in EAS-built APKs regardless of runtime (`useFonts`) or static (`expo-font` config plugin) font loading.
- Keep `.expo`, `dist`, `dist_check`, and `node_modules` out of source control (covered by `.gitignore`).
- Never commit `.env` — it holds the backend base URL and any device-specific overrides.

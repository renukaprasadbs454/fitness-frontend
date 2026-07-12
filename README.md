# Fit Nerve

Fit Nerve is an Expo-powered React Native experience that uses `nativewind`, `zustand`, and the Expo navigation stack to deliver a cross-platform fitness companion.

## Getting started

1. Install the dependencies:
   ```bash
   npm install
   ```
2. Run the development server:
   ```bash
   npm run start
   ```
3. Launch on a specific platform once the packager is running:
   - `npm run android`
   - `npm run ios`
   - `npm run web`

## Project structure

- `App.tsx` — entry point handled by Expo.
- `src/` — application source (screens, hooks, stores, utilities).
- `assets/` — static media, fonts, and local resources.
- `global.css` + `tailwind.config.js` — global styling powered by NativeWind/TailwindCSS.

## Notes

- The project uses Metro overrides defined in `package.json` to pin compatible metro packages.
- Keep `.expo`, `dist`, and `node_modules` out of source control (covered by `.gitignore`).

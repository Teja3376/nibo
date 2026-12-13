# Nibo mobile app

Expo (see `package.json` for the exact SDK), React Native, Expo Router, TypeScript, Android first.

## Expo changes every release
Do not trust memory for Expo or React Native APIs. Check the versioned docs at `https://docs.expo.dev/versions/v58.0.0/` and the index at `https://docs.expo.dev/llms.txt`.

## Commands
```bash
npx expo start --android     # dev server
npm run typecheck
npm test
npm run lint
npx expo-doctor
npx expo install <package>   # always, never npm install for native packages
npm run assets               # after re-exporting models from Blender
```
`android/` and `ios/` are generated. Configure native behaviour in `app.json` and config plugins.

## Structure
```text
src/app/          route files only; each re-exports a page
src/components/   shared components (layout/)
src/modules/<m>/  pages/ components/ hooks/ README.md
src/store/        Zustand stores
src/theme/        design tokens
src/types/        shared contracts
```
- Pages are PascalCase with a `Page` suffix. Hooks are `useXxx.ts` (`.tsx` only with JSX).
- Component order: imports, declaration, React/library hooks, derived values, API hooks, handlers, effects, early returns, JSX. Rules of Hooks always.
- `@/` maps to `src/`. Update the module README when pages, components or hooks change.

## Styling: NativeWind and StyleSheet together
- **NativeWind** (v4, Tailwind 3) for layout, spacing, type, colour, borders and other simple styling.
- **`StyleSheet.create`** for structured, conditional, performance-sensitive or native-specific styles.
- **Reanimated** for animation.
- All values come from `src/theme/tokens.ts`; `tailwind.config.ts` imports it. No loose hex values.
- Don't set the same property both ways on one element.

## State and data
- Zustand: client state. TanStack Query: server state.
- All backend calls go through `src/services/api.ts` (`EXPO_PUBLIC_API_URL`). No sample data in the app.

## 3D room (`src/modules/room`)
- `RoomView.tsx` is an Expo DOM component (web view) running Three.js + Theatre.js. Keep three/DOM code inside `engine/`.
- Native code talks to it only through `RoomView` props, typed in `src/types/character.ts`. Never send arbitrary AI output to the scene.
- Theatre.js drives all body and light timelines. Don't add AnimationMixer clips or another animation system for the same bones.
- `assets/` is generated. Don't edit it.
- Budget: about 160k triangles and under 30 draw calls. 30 fps when calm, nothing when hidden. No shadow maps: room light is baked.

## Voice
- Speech out: `expo-speech`. The mouth runs only between speech start and end, from text visemes (not true audio sync).
- Speech in: not implemented. Do not show a microphone control until it records for real.

## Native capabilities
Prefer Expo modules; otherwise a Kotlin module with the Expo Modules API and a development build. Wake word, background listening, Accessibility control and notifications are not implemented.

## Testing
Jest (`jest-expo`) for logic. Check screens on an Android emulator or phone before calling UI work done.

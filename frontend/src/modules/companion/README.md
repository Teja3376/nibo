# Companion module
The one screen: Nibo's room, caption, dock and menu. The first meeting happens here too.

- `pages/HomePage.tsx` (also the splash while loading, and game cards: tap, Nibo picks it up, `DotReveal`, then the game)
- `components/DotReveal.tsx`
- `components/FloatingDock.tsx`, `components/HomeMenu.tsx` (Play, Schedule, Conversations, Settings)
- `hooks/useLife.ts` (what Nibo does by itself), `hooks/useRoomTaps.ts` (tapping the room), `hooks/useKeyboardHeight.ts`

State: `store/companionStore.ts`. Server calls happen in onboarding (Google sign-in).

First meeting: `components/Onboarding.tsx` asks, in order, for Google sign-in, name, age, languages, then shows what permissions will be needed. Nothing is requested from the phone yet.

`components/Splash.tsx`: a picture of the room (`assets/images/splash-room.jpg`) shown until the 3D room is ready.

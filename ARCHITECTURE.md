# Nibo architecture

Status words: **Implemented** (built and run), **Partial**, **Planned**, **Unsupported**.

## 1. Product
A personal AI companion on Android: a 3D creature in its own room that talks, remembers and helps. Distributed as an APK.

## 2. System context
```mermaid
flowchart TD
    subgraph Phone["Expo app (implemented)"]
      UI[Native screens] --> Store[Zustand + TanStack Query]
        UI -->|typed props| Room[3D room: DOM component]
      UI --> Rules[Local conversation rules] --> Speech[Phone text-to-speech]
    end
    Store -->|EXPO_PUBLIC_API_URL| API[NestJS backend :2410]
    API --> DB[(Neon Postgres)]
    API --> Files[(Neon object storage)]
    API -.-> AI[AI provider: OpenAI, then Gemini]
    Phone -. planned voice session .-> AI
```

## 3. Stack
| Area | Choice | Status |
| --- | --- | --- |
| App | Expo SDK 58.1, React Native 0.88.2, React 19.3, Expo Router, React Compiler, TypeScript 6 | Implemented |
| Styling | NativeWind 4.2.7 (Tailwind 3.4) + StyleSheet + Reanimated 4 | Implemented |
| State | Zustand (preferences persisted with `expo-sqlite/kv-store`), TanStack Query | Implemented |
| 3D | Three.js 0.187, Theatre.js core 0.7.2 (last released 2024) | Implemented |
| Assets | Blender 4.5 | Implemented |
| Backend | NestJS 12, Prisma 7, Neon Postgres and object storage | Partial (runs locally, not hosted) |
| AI | Gemini text replies now; OpenAI Realtime and Gemini Live later | Partial |

The reference `Architecture.md` supplied by the owner describes another app (Dobby). Its conventions are reused; its StyleSheet-only rule and tab bar are not.

## 4. Frontend
Routes in `src/app` only re-export pages from `src/modules/<module>`.

| Route | Page | Data |
| --- | --- | --- |
| `/` | companion/HomePage (splash, onboarding, room, game cards) | room, local rules, server |
| `/game` | game: space dodge | phone and server scores |
| `/history` | history | server |
| `/schedule` | schedule | server |
| `/memory` | memory | server |
| `/settings`, `/settings/[section]` | settings (5 sections, plus what is coming) | preferences |

No bottom tabs: one menu button; pages slide up over the room, which stops drawing while covered. The first launch plays a five-second opening (`plans/opening-experience.md`). Onboarding is a five-step card over the room (Google sign-in, name, age, languages, permissions list); see `plans/onboarding-flow.md`. A card on the floor opens each game. Lamps, TV, curtains, bed, desk, glass and sofa are tapped directly in the 3D view; the sofa (or saying "let's watch TV") sits you beside Nibo with the camera on the TV. Speech is off by default for now.

Left alone, Nibo lives by itself (`companion/hooks/useLife.ts`), borrowing lights it needs and putting them back.

Shared components added (`components/ui`): `Icon`, `IconButton`, `Screen`, `List` (`Group`, `Row`, `ToggleRow`, `ChoiceRows`, `Empty`, `MockNote`).

## 5. Styling
Values live in `src/theme/tokens.ts`; `tailwind.config.ts` imports them. NativeWind for simple styles, StyleSheet for structured ones. Note: NativeWind drops a function `style` on `Pressable`; use `active:` classes. The app is dark only; a light theme is **planned**.

## 6. Backend, AI, memory, tools
**Implemented:** anonymous device sign-in, conversations, reminders, data export, health check, one-question Gemini replies. Also memories the person asks Nibo to keep, game scores and Google sign-in; these three need the pending migrations. **Planned:** OpenAI, voice, tools. Rules are in `backend/AGENTS.md`.
- Providers: one interface, OpenAI first, Gemini second. Realtime voice connects from the phone with a short-lived token from the server; reasoning and tools run on the server. Check each provider's current docs before building.
- Memory: recent messages, summaries, user-chosen facts and tasks in PostgreSQL; pgvector only if needed.
- Tools: DTO-validated, permission-checked, confirmation for sensitive actions, device actions executed by the phone.
- Personality: a separate configuration file.

## 7. Conversation flow (implemented: rules on the phone, Gemini for the rest)
Text → `brain.respond` → typed effects (`room`, `activity`, `save`, `remember`, `open`) + reply (open questions go to Gemini) → speech → activity. Payment words are refused before any other rule. English only.

## 8. Voice
| Capability | Status |
| --- | --- |
| Speech out with phone voice, interruptible | Implemented |
| Mouth shapes from reply text while audio plays | Partial (not audio-synchronised, no visemes from the engine) |
| Microphone, speech recognition, streaming, wake word | Planned |

## 9. Graphify
Developer-only code graph for coding assistants (`graphify` CLI, `graphify-out/`, hooks in `.claude/`). Not a runtime component, stores no user data, and is not Nibo's memory.

## 10. Character events
`src/types/character.ts` defines states, activities, emotions, light changes and speech. `RoomView` accepts only these. The backend must send the same types (**proposed**, not implemented).

## 11. 3D rendering
`RoomView` is an Expo DOM component (web view). The room's light is baked per source (day, moon, ceiling, floor lamp, bedside, TV) into two textures and mixed in a shader, so any combination costs the same. Nibo is lit by matching real-time lights; contact shadow only. About 160k triangles and 23 draw calls (measured in a browser).

Theatre.js drives body clips (`engine/anim.ts`) and light cross-fades. Nibo walks along fixed floor routes and hops on and off furniture; there is no collision system (a test keeps the routes clear of furniture). The camera has four views (room, TV, bed, desk). The bed is baked without a cover: the app draws the sheet, which Nibo gets under and pulls up. At the table it holds a glass or cookie in both hands. Each Theatre.js project is created once (`engine/theatre.ts`), because creating it twice stops the room loading.

## 12. Asset pipeline
```mermaid
flowchart LR
  A[nibo_refined.blend] --> B[living/tools/prep_glb.py] --> C[living/src/nibo.glb]
  R[environment/room.py] --> D[room.glb, light maps, room.json] --> E[environment/denoise.py]
  C --> F[frontend: npm run assets]
  S[environment/space.py] --> G[living/src/space.glb] --> F
  C --> I[environment/splash.py + icons.swift: app icons]
  E --> F
```
`room.py` writes into `living/src`; run `denoise.py` on the two light maps after a bake. Step lists: `.claude/skills/nibo-development/SKILL.md`.

Rig (added to a copy; the approved file had no face rig): head, body, arms, legs, ears (two joints each), brows, crest, 3 tail bones, blink, 4 gaze and 5 mouth shapes. No jaw, cheeks or squint.

## 13. Database, API, real-time
**Implemented.** Neon Postgres tables `User`, `Turn`, `Reminder`, `Memory`, `GameRun` (`backend/prisma/schema.prisma`). REST: `POST /auth/device`, `/conversations`, `/reminders`, `/memories`, `/games`, `POST /ai/reply`, `POST /export`, `GET /health`. The app's client is `frontend/src/services/api.ts`. **Planned:** Swagger, preferences endpoints, streaming for conversation and voice.

## 14. Security
No secrets in the app. Each install gets a random token (stored with `expo-secure-store`; only its hash is on the server) and every row is filtered by its owner. Registration is rate-limited. Google sign-in is written but has not been run (needs a Web OAuth client); without it there is no account recovery. Exports go to a private bucket behind a ten-minute link. The server is not hosted and has no HTTPS yet. Preferences are stored unencrypted on the phone.

## 15. Android native
Alarms, notifications, app launching, foreground service, wake word, Accessibility control: **Planned**. Screen control rules out Google Play. Payments and banking: **Unsupported by design**.

## 16. Environment
`frontend/.env.example`: `EXPO_PUBLIC_API_URL`. `backend/.env.example`: Neon, Gemini, Google and `PUBLIC_URL`.

**Open:** the documents and app use port 2410, but `backend/src/main.ts` and `.env.local` currently say 4000.

## 17. Commands and testing
```bash
cd frontend
npx expo start            # add -c after dependency or config changes
npm run typecheck && npm test && npm run lint && npx expo-doctor
cd ../backend
npx prisma migrate deploy  # applies pending migrations
npm run typecheck && npm test && npm run lint && npm run test:e2e   # e2e uses the real database
```
App tests cover conversation, welcome, animation, routes and game rules. Onboarding, room, game and Gemini replies were seen on an Android emulator. Maestro flows in `frontend/maestro/` have not been run.

## 18. Known limitations
- Not measured on a real phone: frame rate, memory, battery. Models ship as about 16 MB of base64 in the web-view bundle.
- History, schedule and memory need the server running; there is no offline copy.
- A release APK will refuse plain `http`; host the server with HTTPS first.
- Three migrations (`google_sign_in`, `game_runs`, `memories`) are not applied; do not rebuild the server before applying them.
- Game sound and vibration have not been tried on a device.
- No APK or EAS build has been made.

## 19. Next
1. Apply the migrations, then try Google sign-in with a Web OAuth client.
2. Run on a real phone and measure.
3. Host the backend with HTTPS.
4. Microphone and a voice for Nibo; local notifications for reminders.

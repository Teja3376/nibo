# Graph Report - nibo  (2026-12-11)

## Corpus Check
- 151 files · ~78,038 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: (none) 10, .blend 5, .glb 3)

## Summary
- 1248 nodes · 2400 edges · 90 communities (62 shown, 28 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- lighting.ts
- tokens.ts
- src/app.js
- room.py
- prototype/app.js
- types/character.ts
- compilerOptions
- expo
- dependencies
- living/package.json
- createBrain
- frontend/package.json
- devDependencies
- HomePage.tsx
- scene.ts
- api.ts
- dependencies
- compilerOptions
- scripts
- RoomView.tsx
- metro.config.js
- app.e2e-spec.ts
- jest
- global.d.ts
- app.module.ts
- devDependencies
- prep_glb.py
- lighting.ts
- useConversation
- icons.swift
- createWorld
- UserId
- RemindersService
- wire
- world.ts
- maestro
- expo-sqlite
- RunDto
- backend/package.json
- scripts
- useConversation.ts
- room.js
- space.py
- ref_three
- boot
- lighting.js
- ReminderDto
- voice.js
- AuthController
- .oxlintrc.json
- game.ts
- nest-cli.json
- SchedulePage.tsx
- anim.js
- auth.ts
- HealthController
- vitest
- files-sdk
- @nestjs/platform-express@^12.0.1
- @nestjs/schematics@^12.0.0
- oxlint-tsgolint@^7.0.2001
- MemoryPage.tsx
- MemoriesService
- SettingsSectionPage.tsx
- MemoryDto
- react-native-web@~0.21.4
- react-dom@19.3.0
- .reply
- engine/character.ts
- GamesController
- hotspots.ts
- react-native
- RootLayout.tsx
- expo-speech
- react-native-gesture-handler@~3.3.0
- splash.py
- react-native-webview@14.0.1
- @theatre/core@^0.7.2
- expo-symbols@~58.0.5
- icon_square.py
- three@^0.187.0
- opening.ts
- ai.ts
- eslint.config.js
- createStage
- expo-secure-store
- expo-web-browser

## God Nodes (most connected - your core abstractions)
1. `createWorld()` - 25 edges
2. `HomePage()` - 23 edges
3. `UserId` - 22 edges
4. `createGame()` - 21 edges
5. `boot()` - 21 edges
6. `compilerOptions` - 20 edges
7. `wire()` - 20 edges
8. `PrismaService` - 19 edges
9. `react` - 19 edges
10. `react-native` - 19 edges

## Surprising Connections (you probably didn't know these)
- `loadRoom()` --indirect_call--> `info()`  [INFERRED]
  frontend/src/modules/room/engine/room.ts → living/src/app.js
- `talk()` --calls--> `support()`  [EXTRACTED]
  living/src/app.js → living/src/voice.js
- `hear()` --calls--> `think()`  [EXTRACTED]
  living/src/app.js → living/src/voice.js
- `toggleMic()` --calls--> `listen()`  [EXTRACTED]
  living/src/app.js → living/src/voice.js
- `IconButton()` --calls--> `Icon()`  [EXTRACTED]
  frontend/src/components/ui/IconButton.tsx → frontend/src/components/ui/Icon.tsx

## Import Cycles
- None detected.

## Communities (90 total, 28 thin omitted)

### Community 0 - "lighting.ts"
Cohesion: 0.18
Nodes (11): buildState(), Clip, ClipDef, CLIPS, createAnimator(), start(), stop(), DEFS (+3 more)

### Community 1 - "tokens.ts"
Cohesion: 0.20
Nodes (15): IconName, PATHS, styles, styles, Props, styles, Props, styles (+7 more)

### Community 2 - "src/app.js"
Cohesion: 0.08
Nodes (22): AFTER, app, applyTheme(), brain, canvas, card(), defaults, DO (+14 more)

### Community 3 - "room.py"
Cohesion: 0.17
Nodes (22): B(), bake_colours(), ball(), books(), box(), col(), curtain(), cyl() (+14 more)

### Community 4 - "prototype/app.js"
Cohesion: 0.08
Nodes (28): activityList(), addAlarm(), addLog(), addReminder(), back(), card(), closeSheet(), confirm() (+20 more)

### Community 5 - "types/character.ts"
Cohesion: 0.11
Nodes (34): dayPlan(), forActivity(), Plan, REMARKS, startActivity(), useLife(), NAMES, useRoomTaps() (+26 more)

### Community 6 - "compilerOptions"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 7 - "expo"
Cohesion: 0.06
Nodes (31): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, web (+23 more)

### Community 8 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, expo-constants@~58.0.16, expo-haptics@~58.0.8, expo-image@~58.0.19, expo-linking@~58.0.17, expo-router@~58.0.35, expo-splash-screen@~58.0.15, expo-status-bar@~58.0.6 (+16 more)

### Community 9 - "living/package.json"
Cohesion: 0.12
Nodes (19): author, dependencies, @theatre/core@^0.7.2, three@^0.186.0, description, devDependencies, esbuild@^0.25.0, @theatre/core (+11 more)

### Community 10 - "createBrain"
Cohesion: 0.17
Nodes (14): clockText(), createBrain(), ask(), respond(), roomRequest(), takeTime(), parseTime(), resolve() (+6 more)

### Community 11 - "frontend/package.json"
Cohesion: 0.12
Nodes (16): expo-device@~58.0.5, expo-font@~58.0.12, expo-glass-effect@~58.0.6, expo-system-ui@~58.0.7, @expo/ui@~58.1.1, react-native-worklets@0.13.0, main, name (+8 more)

### Community 12 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, jest@^30.5.2, jest-expo@^58.0.16, tailwindcss@^3.4.19, @types/jest@^30.0.0, @types/node@^24.19.5, @types/react@~19.3.0, @types/three@^0.187.0 (+9 more)

### Community 13 - "HomePage.tsx"
Cohesion: 0.12
Nodes (10): DotReveal(), FloatingDock(), HomeMenu(), Dot(), Splash(), useKeyboardHeight(), BUSY, HomePage() (+2 more)

### Community 14 - "scene.ts"
Cohesion: 0.21
Nodes (11): BACK_LEFT, BACK_RIGHT, FRONT_LEFT, LEFT, Leg, raised(), route(), SpotName (+3 more)

### Community 15 - "api.ts"
Cohesion: 0.10
Nodes (23): LANGUAGES, Onboarding(), handleGoogle(), handleNext(), handleSkip(), PERMISSIONS, STEPS, TITLES (+15 more)

### Community 16 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, @aws-sdk/client-s3@^3.1189.0, @aws-sdk/s3-presigned-post@^3.1189.0, @aws-sdk/s3-request-presigner@^3.1189.0, class-transformer@^0.5.1, class-validator@^0.15.1, @neon/config@^1.14.19, @neon/env@^2.1.22 (+16 more)

### Community 17 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, paths, resolveJsonModule, strict, types, extends, include, @/assets/* (+1 more)

### Community 18 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, android, assets, lint, start, test, typecheck, web

### Community 19 - "RoomView.tsx"
Cohesion: 0.33
Nodes (6): BRAND, World, WorldHooks, Props, RoomView(), RoomThing

### Community 20 - "metro.config.js"
Cohesion: 0.29
Nodes (6): { getDefaultConfig }, { withNativeWind }, expo@~58.1.2, nativewind@4.2.7, expo, nativewind

### Community 21 - "app.e2e-spec.ts"
Cohesion: 0.14
Nodes (5): AppModule, setup(), tokens, from, to

### Community 22 - "jest"
Cohesion: 0.40
Nodes (5): jest, moduleNameMapper, preset, testMatch, transformIgnorePatterns

### Community 24 - "app.module.ts"
Cohesion: 0.10
Nodes (14): ConversationsModule, ExportModule, GamesModule, HealthModule, MemoriesModule, SHAPE, PrismaModule, DoneDto (+6 more)

### Community 25 - "devDependencies"
Cohesion: 0.09
Nodes (21): devDependencies, @nestjs/cli@^12.0.0, @nestjs/testing@^12.0.1, oxlint@^1.58.0, prisma@^7.10.1, source-map-support@^0.5.21, @types/express@^5.0.0, @types/supertest@^7.0.0 (+13 more)

### Community 26 - "prep_glb.py"
Cohesion: 0.15
Nodes (14): body_weights(), bone_for(), ear_weights(), lip_z(), look(), fn(), poly_dist(), rigid() (+6 more)

### Community 27 - "lighting.ts"
Cohesion: 0.08
Nodes (18): roomInfo, c(), createLighting(), apply(), retarget(), KEYS, LIGHTS, Sky (+10 more)

### Community 28 - "useConversation"
Cohesion: 0.27
Nodes (13): useConversation(), ask(), askSeries(), call(), comeBack(), greet(), interrupt(), meet() (+5 more)

### Community 29 - "icons.swift"
Cohesion: 0.23
Nodes (6): AppKit, background(), color(), nibo(), owner(), save()

### Community 30 - "createWorld"
Cohesion: 0.18
Nodes (15): thingAt(), createWorld(), direct(), doze(), enter(), finish(), frame(), moveTo() (+7 more)

### Community 31 - "UserId"
Cohesion: 0.10
Nodes (5): ConversationsController, ConversationsService, group(), Row, TurnDto

### Community 32 - "RemindersService"
Cohesion: 0.08
Nodes (5): UserId, ExportController, ExportService, RemindersController, RemindersService

### Community 33 - "wire"
Cohesion: 0.25
Nodes (20): attend(), caption(), closeInput(), closePanel(), count(), fadeBubble(), hear(), icon() (+12 more)

### Community 36 - "world.ts"
Cohesion: 0.14
Nodes (16): lightA, lightB, roomGlb, LAMPS, SCALE, createSheet(), FRONT, HEAD (+8 more)

### Community 37 - "maestro"
Cohesion: 0.50
Nodes (3): MAESTRO_CLI_NO_ANALYTICS, /Users/apple/.maestro/bin/maestro, maestro

### Community 40 - "backend/package.json"
Cohesion: 0.12
Nodes (15): author, rxjs@^7.8.1, description, prettier@^3.4.2, supertest@^7.0.0, @types/node@^24.0.0, @types/node, license (+7 more)

### Community 41 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, format, lint, postinstall, start, start:debug, start:dev (+7 more)

### Community 42 - "useConversation.ts"
Cohesion: 0.23
Nodes (9): FIRST_HELLO, hello(), SUGGESTIONS, welcomeLine(), askNibo(), Preferences, PreferencesState, storage (+1 more)

### Community 43 - "room.js"
Cohesion: 0.47
Nodes (4): info(), loadMap(), loadRoom(), television()

### Community 44 - "space.py"
Cohesion: 0.21
Nodes (11): ball(), banded(), blend(), lathe(), lin(), mat(), obj(), ocean() (+3 more)

### Community 45 - "ref_three"
Cohesion: 0.25
Nodes (9): e, loadCharacter(), apply(), morph(), shift(), turn(), material(), q (+1 more)

### Community 46 - "boot"
Cohesion: 0.42
Nodes (10): boot(), calm(), doActivity(), frame(), live(), moveTo(), nextHop(), resize() (+2 more)

### Community 47 - "lighting.js"
Cohesion: 0.33
Nodes (9): c(), createLighting(), apply(), retarget(), KEYS, LIGHTS, targetValues(), timeFromClock() (+1 more)

### Community 49 - "voice.js"
Cohesion: 0.28
Nodes (7): caps, listen(), speak(), stopSpeaking(), support(), think(), visemes()

### Community 50 - "AuthController"
Cohesion: 0.13
Nodes (4): AuthController, google(), GoogleService, random()

### Community 51 - ".oxlintrc.json"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 52 - "game.ts"
Cohesion: 0.06
Nodes (34): spaceGlb, createBlasts(), createPowers(), glow(), instances(), dot(), createGame(), frame() (+26 more)

### Community 53 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 54 - "SchedulePage.tsx"
Cohesion: 0.26
Nodes (7): KEY, useSchedule(), useScheduleActions(), SchedulePage(), handleRemove(), renderItem(), WHEN

### Community 55 - "anim.js"
Cohesion: 0.40
Nodes (4): buildState(), CLIPS, createAnimator(), PROPS

### Community 56 - "auth.ts"
Cohesion: 0.11
Nodes (8): Authed, AuthGuard, AuthModule, AuthService, FinishDto, Pending, StartDto, PrismaService

### Community 63 - "MemoryPage.tsx"
Cohesion: 0.27
Nodes (7): confirmDelete(), KEY, useConversationActions(), useConversations(), HistoryPage(), handleClear(), handleClear()

### Community 65 - "SettingsSectionPage.tsx"
Cohesion: 0.19
Nodes (19): Icon(), ChoiceRows(), Empty(), Group(), MockNote(), Row(), RowProps, ToggleRow() (+11 more)

### Community 69 - ".reply"
Cohesion: 0.12
Nodes (4): AiController, AiProvider, AiService, GeminiProvider

### Community 70 - "engine/character.ts"
Cohesion: 0.18
Nodes (13): Pose, e, loadCharacter(), apply(), morph(), shift(), turn(), material() (+5 more)

### Community 72 - "hotspots.ts"
Cohesion: 0.39
Nodes (5): GAMES, cardRest(), createCards(), face(), SPOTS

### Community 73 - "react-native"
Cohesion: 0.27
Nodes (6): IconButton(), GameView(), feel(), GamePage(), handleOver(), saveRun()

### Community 74 - "RootLayout.tsx"
Cohesion: 0.25
Nodes (6): inner, RootLayout(), sheet, theme, expo-splash-screen, react-native-safe-area-context

### Community 84 - "opening.ts"
Cohesion: 0.35
Nodes (9): brandOpacity(), darkness(), ENTER_AT, fade(), OPENING_MS, sceneAt(), SceneId, SCENES (+1 more)

### Community 85 - "ai.ts"
Cohesion: 0.25
Nodes (4): AiModule, AskDto, PERSONALITY, @nestjs/throttler

### Community 86 - "eslint.config.js"
Cohesion: 0.29
Nodes (6): { defineConfig }, expoConfig, eslint@^9.0.0, eslint-config-expo@~58.0.4, eslint, eslint-config-expo

### Community 87 - "createStage"
Cohesion: 0.43
Nodes (6): createStage(), apply(), glide(), lens(), resize(), V()

## Knowledge Gaps
- **4 isolated node(s):** `/Users/apple/.maestro/bin/maestro`, `MAESTRO_CLI_NO_ANALYTICS`, `AppKit`, `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 420 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `HomePage.tsx` to `SettingsSectionPage.tsx`, `tokens.ts`, `types/character.ts`, `dependencies`, `react-native`, `useConversation.ts`, `frontend/package.json`, `api.ts`, `RoomView.tsx`, `game.ts`, `SchedulePage.tsx`, `MemoryPage.tsx`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **What connects `/Users/apple/.maestro/bin/maestro`, `MAESTRO_CLI_NO_ANALYTICS`, `AppKit` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `src/app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08045977011494253 - nodes in this community are weakly interconnected._
- **Why does `colors` connect `tokens.ts` to `SettingsSectionPage.tsx`, `RootLayout.tsx`, `HomePage.tsx`, `api.ts`, `RoomView.tsx`, `game.ts`, `SchedulePage.tsx`, `MemoryPage.tsx`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `prototype/app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08156028368794327 - nodes in this community are weakly interconnected._
- **Why does `createWorld()` connect `createWorld` to `lighting.ts`, `world.ts`, `engine/character.ts`, `hotspots.ts`, `RoomView.tsx`, `createStage`, `lighting.ts`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `types/character.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10853658536585366 - nodes in this community are weakly interconnected._
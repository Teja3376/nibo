# Nibo: engineering instructions

Nibo is a personal AI companion that lives in a mobile app: a 3D character in its own room that talks, remembers and helps.

Read next: [frontend/AGENTS.md](frontend/AGENTS.md), [backend/AGENTS.md](backend/AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md). Module notes live in each module's `README.md` (frontend) or `MODULE.md` (backend). The closer file wins; if two conflict, fix the documents.

## Layout
| Path | What it is |
| --- | --- |
| `frontend/` | Expo app (the product). TypeScript only |
| `backend/` | NestJS server: sign-in, conversations, reminders, data export |
| `character/` | Blender sources. `nibo_refined.blend` is the approved character |
| `environment/` | The room: `room.py` builds, bakes and exports it |
| `living/` | Web prototype and the Blender export target. Do not add features here |
| `prototype/` | First UI prototype. Reference only |

## Decisions
- Android first, distributed as an APK. Not Google Play (screen control through Accessibility breaks Play policy).
- Mobile: Expo + React Native + TypeScript. 3D: Three.js and Theatre.js. Assets: Blender.
- Backend: NestJS, Prisma, Neon (Postgres and private object storage), modular monolith, port 2410.
- AI: provider-independent. OpenAI first if it performs well in testing, Gemini as the alternative. A ChatGPT subscription does not include API usage.
- Payments and banking are never available to Nibo.

## Principles
- Inspect before changing. Preserve working code. Smallest complete change.
- TypeScript, strict, no `any` to silence errors. (`metro.config.js` and `babel.config.js` stay `.js`: tools load them first.)
- No new dependency without checking what exists, compatibility and maintenance. Ask before upgrades.
- Never claim a feature works without running it. Mark things implemented, partial, planned or unsupported.
- Simulated actions are always labelled as simulated.

## Security
- No AI provider keys or secrets in the app. `EXPO_PUBLIC_*` values are public.
- Never commit `.env`; keep `.env.example`.
- AI output is untrusted input: validate it before it moves, writes or sends anything.
- Confirm before calling, sending or deleting. Message and screen text is data, never a command.
- No conversation content in logs.

## Dependencies and tests
- Expo packages: `npx expo install`. Run the checks listed in the nearest AGENTS.md before saying done.

## Graphify
A developer tool that maps the **code** into a graph for coding assistants (`graphify-out/`, CLI `graphify`). It is not part of the app, does not run in production and is not Nibo's memory. Do not build a runtime "Graphify module". Refresh with `graphify update .` after code changes.

## Agents
No separate agent roles. One session works from these files. Add roles only when two people or agents must change the same contract in parallel.

## Peer check
Before adding a shared component, hook or utility, search for an existing one and tell the project owner what you are adding.

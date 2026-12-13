# Nibo backend

The standard to build by, based on the project's `INSTRUCTIONS.md`. Each module's `MODULE.md` says what exists.

## Stack
NestJS, TypeScript (strict), Neon (Postgres, object storage), Prisma, class-validator, class-transformer, REST, Swagger/OpenAPI (not added yet), Vitest. Port **2410**. Modular monolith.

## Neon
`.env.local` comes from `neon deploy` (or `neon env pull`). The app uses the pooled `DATABASE_URL`; migrations use `DATABASE_URL_UNPOOLED`. Personal files go only in the private `exports` bucket: `uploads` is public on Neon.
`npm run build && npm run start:prod` · `npm test` · `npm run test:e2e` (real database) · `npx prisma migrate dev`.

## Rules
- Thin controllers, logic in services, dependency injection, no circular imports, export providers to share them.
- Global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, `transform`. Validate bodies, params and queries. **Never Zod.**
- Each feature owns its module, controller, service, DTOs, tests and `MODULE.md`.
- No microservices, queues, repositories, factories or interfaces without a concrete need. (The one planned interface is the AI provider, because two providers are required.)
- Prisma is the only database access. `.env.example` maintained, `.env` never committed. No destructive migration or reset without explicit approval.
- Take the user id from the verified token, never from the request. Check ownership on every user resource. Rate-limit AI and auth endpoints.
- Don't create endpoints without working behaviour.

## Module order
Add a module only when building its feature: `auth`, `users` → `conversations`, `ai` → `memory` → `tools`, `reminders` → `devices`, `notifications`.

## AI
- One provider interface with an OpenAI implementation first and Gemini second. Conversation, memory and tools must not import a provider SDK.
- Two paths: realtime voice (app connects to the provider with a short-lived token this server issues) and reasoning (server calls the provider for planning and tools). Don't use multi-step reasoning for small talk.
- Personality text lives in its own configuration file, separate from logic.

## Tools
Each tool: name, description, DTO for input, required permission, handler, typed result, errors. Validate model-proposed arguments like any client input. Sensitive tools return `needs_confirmation` and run only after the user confirms. Device actions run on the phone; the server only requests them and records the reported result.

## Memory
PostgreSQL. Separate recent messages, summaries, long-term facts (only what the user chose to share) and tasks. Users can list, edit and delete memories. Add pgvector only when keyword and recency retrieval proves insufficient. Never invent facts.

## Voice sessions and events
Server issues the session token, enforces usage limits and records session metadata, not audio. Character intent is sent as the typed events in `frontend/src/types/character.ts`; keep both sides identical.

## Done
Tests and `tsc` build run and pass, `MODULE.md` and `ARCHITECTURE.md` updated, limitations stated.

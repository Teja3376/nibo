# Conversation module
- `brain.ts` — local rules: alarms and reminders with confirmation, room commands, payment refusal. Pure, tested in `brain.test.ts`.
- `hooks/useConversation.ts` — one turn: thinking, reply, speech, then the activity, or opening what the reply asks for (`Reply.open`).

With a server set, questions the rules cannot answer (`Reply.ai`) are answered by `POST /ai/reply`; the built-in reply is the fallback.

Limits: English phrases only; notes are not persisted and never ring; AI answers are text only, with no memory of earlier turns.

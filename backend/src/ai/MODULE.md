# ai
`POST /ai/reply` (`text`, signed in, 20 a minute): one short reply from Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL` optional, default `gemini-flash-lite-latest`). Personality in `personality.ts`. No earlier turns are sent. The text goes to Google; it is never logged here. OpenAI is not wired (no key).

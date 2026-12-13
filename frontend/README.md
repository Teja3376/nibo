# Nibo app

Expo / React Native. Rules in [AGENTS.md](AGENTS.md), design in [../ARCHITECTURE.md](../ARCHITECTURE.md).

```bash
npm install
cp .env.example .env.local     # where the server is
adb reverse tcp:2410 tcp:2410  # emulator or USB phone
npx expo start                 # needs Expo Go for SDK 58
npm run typecheck && npm test && npm run lint
```
Start the server first: see [../backend/AGENTS.md](../backend/AGENTS.md).

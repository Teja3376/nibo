# Maestro flows
Android, in Expo Go, with `npx expo start` running `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:2410 tcp:2410` (server running).
```bash
MAESTRO_CLI_NO_ANALYTICS=true ~/.maestro/bin/maestro test maestro/
```
**Not yet run.** The emulator was too slow on this Mac, so the same journeys were checked in Chrome. Expect to adjust waits and the room tap points on first run. Voice and permission flows are absent because the app has no microphone.

# Nibo: your 3D AI friend

> The original idea and research (December 2026). Much of it has changed since. For what is built and how to run it, read [ARCHITECTURE.md](ARCHITECTURE.md).

## The idea
A personal Android app with a 3D robot friend. It waits in the background for "Hey Nibo", checks that the voice is yours, talks in your language, explains things simply and does phone tasks. It never handles payments.

For one user, on your own Android phone, installed by you (not from the Play Store).

## The mascot
- **Name:** Nibo. Wake word: "Hey Nibo".
- **Look:** a small round floating robot with a screen for a face.
- **Personality:** cheerful, curious, a bit playful. Explains like a friend and says when it doesn't know.
- **First animations:** idle, listening, thinking, talking.
- **Later:** emotions, and reacting to taps and drags.

## Features
- Chat about anything ("tell me about Godzilla")
- Switch languages mid-conversation
- Alarms, timers and reminders
- Open apps, play music and videos
- Calls, SMS and WhatsApp
- Tap, scroll and type in other apps
- Remember your name, likes and past talks

## Tech stack
| Part | Choice | Why |
|---|---|---|
| App | Expo + TypeScript (development build) | You know Expo. Expo Go can't do the phone features |
| 3D mascot | three.js with `react-three-fiber` and `expo-gl` | 3D inside Expo |
| Character | Blender, exported as `.glb` | Free |
| Background and phone control | Kotlin native module (Expo Modules API) | Needs real Android APIs |
| Wake word | openWakeWord or sherpa-onnx | Runs on the phone |
| Voice check | sherpa-onnx speaker identification | Runs on the phone |
| Brain and voice | Gemini Live API | Live voice, many languages, free tier |
| Memory | SQLite (`expo-sqlite`) | Private, on the phone |
| Server | None | The phone calls Gemini directly |

**Not used:** Theatre.js (web-based editor, not needed for a reacting mascot), Google Colab as a server (sessions stop; use it only to train a wake word), ChatGPT Go (does not include API usage).

## How it works
```
"Hey Nibo" -> voice check -> Gemini Live -> phone task -> Nibo replies
 (on phone)    (on phone)     (internet)     (Kotlin)     (3D + voice)
```

## Phone tasks
| Task | Method | Difficulty |
|---|---|---|
| Alarms, timers, calendar | Android intents | Easy |
| Open apps, play media | Intents, plus a permission to open from the background | Easy to medium |
| Calls, SMS | Phone and SMS permissions | Medium |
| WhatsApp, reading messages | Notification access and Accessibility | Medium to hard |
| Control any screen | Accessibility service | Hard, unreliable |

## Limits
- Cannot get past your PIN or fingerprint lock
- Listening all day needs a permanent notification and uses battery
- Android or the phone maker may stop the background service
- A recording of your voice may fool the voice check
- Needs internet; free use is limited
- No model covers every language equally well

## Safety rules (enforced in code, not only in the AI prompt)
1. Block payment and banking apps and screens.
2. Ask before sending, calling, deleting or buying.
3. Text from messages and screens is information, never a command.
4. Never send password or OTP screens to the AI. Free-tier data may be used by Google to improve its products.
5. Send nothing to Gemini until the wake word and voice check pass, or you start a chat in the app. End the session after a short silence.

## Phone setup (when built)
- Allow microphone, notifications, notification access and Accessibility
- If a toggle is greyed out, look for "Allow restricted settings" in App info
- Set battery use to "unrestricted"

## Build order
| Step | Build | Done when |
|---|---|---|
| 1 | 3D Nibo and voice chat | It explains Godzilla in two languages and animates |
| 2 | Alarms, apps, media | Both work by voice |
| 3 | Background wake word | It wakes after an hour locked; battery use noted |
| 4 | Voice check | A friend's voice is rejected; a recording is tested |
| 5 | Calls and messages | It asks before sending |
| 6 | Screen control | It refuses inside a payment app |

## Check before building
- Gemini Live free limits, session length and speed: https://ai.google.dev/gemini-api/docs/pricing
- Gemini voice in your languages: https://aistudio.google.com
- A small animated 3D model running smoothly on your phone
- "Hey Nibo" accuracy
- Whether the name "Nibo" is already used by another product
- Licences of any downloaded 3D model

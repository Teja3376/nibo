# Nibo UX audit, 11 December 2026

Method: the `mobile-app-studio` skill's checklists, applied to the app running in **Chrome** (Expo web build) at 320, 400, 480 and 1000 px wide. The Android emulator lagged badly on this Mac and the owner asked for Chrome instead. Nothing below is verified on Android or a real phone after the redesign.

## Before
The app opened with four form screens, had four floating buttons over the room, a loading screen that was blank, settings that did nothing, and Nibo repeated one greeting and hopped everywhere.
Screenshots: `screenshots/before/`.

## Issues and fixes
| Pri | Area | Problem | Fix |
|---|---|---|---|
| P0 | Onboarding | Four form screens before meeting Nibo | Removed. The room opens; Nibo greets and asks your name; "Skip"; suggestions once |
| P0 | Layout | Empty bands; room did not fill wide windows | Camera lens adapts to the screen; top edge kept on the wall |
| P1 | Loading | Blank screen, no recovery | Still of Nibo while loading; "Try again" on failure |
| P1 | Navigation | Four competing buttons | One menu: Schedule, Conversations, Settings |
| P1 | Room | Lights hidden in a panel | Tap the lamp, TV or curtains; tap bed, desk or sofa to send Nibo |
| P1 | Character | Sleep looked like standing, then like lying on its back | Bed turned sideways; Nibo props on the pillows under a duvet |
| P1 | Motion | Hopped everywhere | Walks on the floor; hops only on and off furniture |
| P1 | Character | Did nothing on its own | Watches TV, studies, relaxes, sleeps; asks to watch its series; comes when tapped or messaged |
| P1 | Input | While Nibo spoke, typing took two taps | Pill opens the input; separate stop button |
| P1 | Keyboard | Keyboard would cover Nibo | View slides up with the keyboard (**untested: Chrome has no soft keyboard**) |
| P1 | Settings | Language, model, notifications, permissions did nothing | Listed under "Coming later" |
| P1 | Trust | Sample data looked like the user's | "Examples, not your data" banner |
| P2 | Persistence | Onboarding could reappear on every launch | Preferences read before first render |
| P2 | Web | Delete confirmations did nothing | Browser confirm fallback |
| P2 | Copy | One greeting; long error-like fallback | Time-of-day greetings; short answers for small talk |
| P2 | Accessibility | Dock controls not exposed as buttons | Roles, labels and test ids added |
| P3 | Visual | Dim character at night, window sill through curtains | Brighter fill; curtains moved forward |

After screenshots: `screenshots/after/`.

## Tested in Chrome
First launch with a name and with Skip; suggestion; long message; interrupt; empty send disabled; menu to each page; delete conversations; returning user; offline after load; tap switches for floor lamp, TV, curtains, ceiling; bed tap; walking; sleeping; studying; tap to wake; the series question and "Ok, go and watch". Type check, lint, 6 unit tests, Expo Doctor 20/20.

## Found by the owner after the first report, then fixed
- Nibo stayed tilted and appeared to float after getting out of bed: the lean was never reset. The first round tested falling asleep but not getting up.
- The tail stood up while asleep: now tucked.
- Found while re-testing: the floor lamp's tap area covered the desk; Nibo stood on the desk stool.

Re-tested in Chrome: bed to centre by message and by tap, centre to desk, desk to bed, centre to sofa and back.

## Not tested
- Android after the redesign: safe areas, soft keyboard, back button, backgrounding, performance, battery.
- Maestro flows (`frontend/maestro/`): syntax checked, never run.
- Microphone and permission journeys: **there is no microphone yet**. Adding one needs a native speech library and a development build.
- Screen readers, reduced motion, slow network, backend or AI failure (neither exists).

## Still weak
- Closed eyes look like pale domes with no clear lash line (needs a better eyelid shape in Blender).
- Sleeping Nibo is a posed standing rig, not a modelled sleep pose; ears can touch the headboard.
- Walking has no turning steps or foot locking; feet can slide slightly.
- The books and desk work are hard to see from the fixed camera.

## Tools
- `mobile-app-studio`: installed in `.claude/skills/` (MIT, documents only).
- Maestro 2.13.0 in `~/.maestro`; MCP registered in `.mcp.json` (loads in a new Claude Code session).
- Impeccable: not installed, to avoid two overlapping design skills.
- Design reference sites (Dribbble, Mobbin and others) were **not** studied.

# Opening: "Nibo is waking up to meet you"

![Frames from the browser preview](reports/screenshots/opening.png)

Five seconds, first launch only. A tap skips it. Settings > About > "Meet Nibo again" replays it on the next start.

| Time | What happens |
| --- | --- |
| 0–0.8 s | Dark screen lifts on a moonlit room; table lamp, then standing lamp |
| 0.8–2.0 s | Nibo's head and ears rise, tail sways |
| 2.0–3.3 s | Eyes open to the camera, a blink, a head tilt, a smile |
| 3.3–4.3 s | NIBO and "Your little world. Always with you." |
| 4.3–5.0 s | Camera eases to the normal room, real time of day returns, then the controls appear |

Returning users get the room picture while it loads, then Nibo's usual greeting. Returning from the background replays nothing.

## Files
`frontend/src/modules/room/engine/opening.ts` (typed storyboard, tested) · `anim.ts` (`wake` clip) · `world.ts` (plays it) · `scene.ts` (`opening` view) · `RoomView.tsx` (dark cover, wordmark) · `companion/pages/HomePage.tsx` and `components/layout/RootLayout.tsx` (launch flow, system splash).

## The character rig
17 bones: root, body, head, arms, legs, ears (two joints each), brows, crest, three tail bones. 10 face shapes: blink, four gaze, closed, open, oo, wide, sad. No animation clips are stored in the model.
**Working:** breathing, head raise and tilt, ear reaction, tail sway, crest, eyes opening, blink, gaze, brows, smile.
**Missing:** no jaw, cheeks or squint. Sitting is only the legs swinging forward and a small drop, which reads weakly from the front. The yellow tip has no control of its own.

## Where this differs from the brief
- Theatre.js drives the motion, not AnimationMixer: the model has no clips and the project allows one animation system.
- Sound is not included. It is optional, and there are no licensed sounds in the project.
- Android 12+ allows only a centred icon on a colour for the system splash, so it cannot show the room.

## Performance
The one loaded model and room are reused; no extra lights or shadows; 60 fps only while it plays. Not measured on a device.

## Tests
- 18 Jest tests, typecheck and lint pass.
- Browser (400×867): the five scenes, hand-over to onboarding, and no replay for a returning user.
- **Not done:** Android (the Mac was overloaded), the system splash (needs an APK or `npx expo run:android`), background and resume, slow load, 3D failure fallback, other screen sizes, reduced motion, frame rate and memory.

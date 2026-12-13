---
name: nibo-development
description: Use when changing Nibo's character, room, lighting, animations, conversation commands or character events - gives the asset pipeline, the order of files to touch and how to verify each kind of change
---

# Nibo development recipes

Standards are in AGENTS.md files. These are the step lists.

## Change the character export (rig, face shapes, fur)
1. Edit `living/tools/prep_glb.py`. Never save over `character/nibo_refined.blend`.
2. From `nibo/`: `/Applications/Blender.app/Contents/MacOS/Blender -b character/nibo_refined.blend -P living/tools/prep_glb.py -- "$PWD/character/nibo_rig.blend" "$PWD/living/src/nibo.glb"`
3. `cd frontend && npm run assets`
4. Check a close-up of the face open, half and closed, and the ears from the front (inside-out surfaces only show in Three.js).

## Change the room or its lighting
1. Edit `environment/room.py` (Three.js axes; `B()` converts).
2. Draft: `Blender -b --factory-startup -P room.py -- "$PWD/draft" "$PWD/draft" 1024 8` (under a minute).
3. Final: output to `living/src` at `2048 96` (many minutes; run in background), then `npm run assets`.
4. If furniture moved, update `SPOTS` and routes in `frontend/src/modules/room/engine/scene.ts`, and the TV yaw in `room.ts`.
5. Look at day, moonlight, TV only, each lamp alone and the ceiling light.

## Change the space models or the app icon
1. `environment/space.py` (ship, planets, rocks), then `cd frontend && npm run assets`.
2. Icon: `splash.py` renders Nibo, `icons.swift` composes the icons.

## Add a game
Add it to `modules/game/constants/games.ts` (one card per game) and give it a route.

## Add a character behaviour
1. Add a Theatre clip in `engine/anim.ts` (props listed there; only rigged things move).
2. Add the value to `src/types/character.ts`, then map it in `engine/world.ts`.
3. Rig has: head, body, arms, legs, ears, brows, crest, 3 tail bones, blink, 4 gaze shapes, 5 mouth shapes. No jaw, cheeks or squint.

## Add a conversation command
1. Rule in `modules/conversation/brain.ts`, test in `brain.test.ts` first. Payment words are checked before everything.
2. Effects go out as `room`, `activity`, `save`, `remember` or `open` on the reply. Never claim a device action.

## Verify
`npm run typecheck && npm test && npm run lint && npx expo-doctor`, then run on Android and look. Then `graphify update .` from `nibo/`.

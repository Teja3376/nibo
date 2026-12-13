import { CLIPS } from './anim';
import { brandOpacity, darkness, ENTER_AT, OPENING_MS, sceneAt, SCENES, WAKE_AT } from './opening';

// only the clip data is wanted; the real library needs a browser
jest.mock('@theatre/core', () => ({}));

test('the scenes follow on from each other and fill five seconds', () => {
  SCENES.forEach((s, i) => expect(s.start).toBe(i ? SCENES[i - 1].start + SCENES[i - 1].duration : 0));
  expect(SCENES.at(-1)!.start + SCENES.at(-1)!.duration).toBe(OPENING_MS);
  expect([sceneAt(-5), sceneAt(2000), sceneAt(99_999)]).toEqual(['room_reveal', 'nibo_greeting', 'enter_application']);
});

test('dark at the start, brand only in its scene, and the wake clip ends as the app arrives', () => {
  expect([darkness(0), darkness(800)]).toEqual([1, 0]);
  expect([brandOpacity(3000), brandOpacity(4000), brandOpacity(OPENING_MS)]).toEqual([0, 1, 0]);
  expect(WAKE_AT + CLIPS.wake[0] * 1000).toBe(ENTER_AT);
});

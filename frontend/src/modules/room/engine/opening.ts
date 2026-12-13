// The first-launch opening, "Nibo is waking up to meet you", as data. Times are milliseconds.
export const SCENES = [
  { id: 'room_reveal', start: 0, duration: 800 },
  { id: 'nibo_awakens', start: 800, duration: 1200 },
  { id: 'nibo_greeting', start: 2000, duration: 1300 },
  { id: 'brand_reveal', start: 3300, duration: 1000 },
  { id: 'enter_application', start: 4300, duration: 700 },
] as const;
export type SceneId = (typeof SCENES)[number]['id'];

export const OPENING_MS = 5000;
export const BRAND = { logo: 'NIBO', tagline: 'Your little world. Always with you.' } as const;
/** the table lamp first, then the standing lamp */
export const LAMPS = [{ at: 150, light: 'bed' }, { at: 900, light: 'floor' }] as const;
export const WAKE_AT = 800;
export const ENTER_AT = 4300;

export const sceneAt = (ms: number): SceneId => [...SCENES].reverse().find((s) => ms >= s.start)?.id ?? SCENES[0].id;

const fade = (ms: number, from: number, over: number) => Math.min(1, Math.max(0, (ms - from) / over));
/** how dark the screen is: black at first, gone by the end of the first scene */
export const darkness = (ms: number) => 1 - fade(ms, 0, SCENES[0].duration);
export const brandOpacity = (ms: number) => fade(ms, 3300, 500) * (1 - fade(ms, ENTER_AT, 400));

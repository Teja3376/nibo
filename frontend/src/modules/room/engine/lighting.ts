// NiboLightingController: one place for the room's light state. Theatre.js eases every change.
import * as THREE from "three";
import { types, createRafDriver } from "@theatre/core";

import type { RoomLights, TimeOfDay } from "@/types/character";
import type { loadRoom } from "./room";
import { timelines } from "./theatre";

const c = (hex: number) => new THREE.Color(hex);
// what each time of day does to the two sky sources and to the view outside
interface Sky { day: [THREE.Color, number]; moon: number; top: number; bottom: number; orb: number; hill: number; stars: number; amb: number }
export const TIMES: Record<Exclude<TimeOfDay, "auto">, Sky> = {
  morning: { day: [c(0xffd9b0), 2.3], moon: 0, top: 0x8fc3e8, bottom: 0xffd9bd, orb: 0xfff0c2, hill: 0x4d7a62, stars: 0, amb: .05 },
  day: { day: [c(0xfff4e6), 3.1], moon: 0, top: 0x5fa9e6, bottom: 0xcdeaf7, orb: 0xfffbe6, hill: 0x4a7d55, stars: 0, amb: .07 },
  evening: { day: [c(0xff8a45), 1.5], moon: .25, top: 0x3b4a82, bottom: 0xf09562, orb: 0xffd08a, hill: 0x2b3346, stars: .15, amb: .028 },
  night: { day: [c(0x000000), 0], moon: 1, top: 0x050a1c, bottom: 0x1c2c52, orb: 0xe9eefc, hill: 0x060b18, stars: 1, amb: .032 },
};
export function timeFromClock(h: number): Exclude<TimeOfDay, "auto"> {
  return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "day" : h >= 17 && h < 20 ? "evening" : "night";
}
export const LIGHTS: RoomLights = { ceiling: false, floor: false, bed: false, tv: false, curtains: false, time: "auto" };

const KEYS = ["dayR", "dayG", "dayB", "moon", "ceiling", "floor", "bed", "tv", "curtains", "amb", "stars",
  "topR", "topG", "topB", "botR", "botG", "botB", "orbR", "orbG", "orbB", "hillR", "hillG", "hillB"] as const;
type Values = Record<(typeof KEYS)[number], number>;

export function targetValues(state: RoomLights, hour: number): Values {
  const t = TIMES[state.time === "auto" ? timeFromClock(hour) : state.time];
  const shut = state.curtains ? .18 : 1;
  const v: Record<string, number> = { dayR: t.day[0].r * t.day[1] * shut, dayG: t.day[0].g * t.day[1] * shut, dayB: t.day[0].b * t.day[1] * shut, moon: t.moon * shut,
    ceiling: +state.ceiling, floor: +state.floor, bed: +state.bed, tv: +state.tv, curtains: +state.curtains, amb: t.amb, stars: t.stars };
  for (const [key, hex] of [["top", t.top], ["bot", t.bottom], ["orb", t.orb], ["hill", t.hill]] as const) {
    const col = c(hex); v[key + "R"] = col.r; v[key + "G"] = col.g; v[key + "B"] = col.b;
  }
  return v as Values;
}

export async function createLighting(scene: THREE.Scene, room: Awaited<ReturnType<typeof loadRoom>>, hour = () => new Date().getHours()) {
  const state: RoomLights = { ...LIGHTS };

  // a single eased 0→1 timeline: every transition is "from where we are" to "where we want to be"
  const driver = createRafDriver({ name: "lights" });
  const key = (id: string, position: number, value: number) => ({ id, position, value, connectedRight: true, handles: [.45, 1, .55, 0], type: "bezier" });
  const project = timelines("Nibo Lights", {
    definitionVersion: "0.4.0",
    revisionHistory: ["l1"],
    sheetsById: { fade: { staticOverrides: { byObject: {} }, sequence: { type: "PositionalSequence", length: 1, subUnitsPerUnit: 30,
      tracksByObject: { mix: { trackIdByPropPath: { '["amount"]': "m" }, trackData: { m: { type: "BasicKeyframedTrack", keyframes: [key("a", 0, 0), key("b", 1, 1)] } } } } } } },
  });
  await project.ready;
  const sheet = project.sheet("fade");
  let amount = 1;
  sheet.object("mix", { amount: types.number(0) }).onValuesChange((v) => { amount = v.amount; }, driver);

  let now = targetValues(state, hour()), from = now, to = now;

  // matching real-time lights, so Nibo, the lamp shades and the glass are lit like the room
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a5344, 0);
  const windowLight = new THREE.DirectionalLight(); windowLight.position.set(.8, 3.2, -3);
  const frontFill = new THREE.DirectionalLight(0xdfe6ff, 0); frontFill.position.set(-1.5, 2.5, 4);
  const point = (p: readonly number[], color: number) => { const l = new THREE.PointLight(color, 0, 0, 2); l.position.set(p[0], p[1], p[2]); scene.add(l); return l; };
  const pts = room.info.points;
  const ceil = point([pts.ceiling[0], pts.ceiling[1] - .15, pts.ceiling[2]], 0xffe2bd), floor = point(pts.floor, 0xffb266), bed = point(pts.bed, 0xffa95c);
  const tv = point([pts.tv[0] + .45, pts.tv[1], pts.tv[2] + .2], 0xffffff);
  scene.add(hemi, windowLight, frontFill);

  const u = room.uniforms;
  function apply(v: Values, dt: number) {
    const day = new THREE.Color(v.dayR, v.dayG, v.dayB), moon = c(0x8fb2ff).multiplyScalar(v.moon * 2.1);
    room.tv.update(v.tv > .01 ? dt : 0);
    const screen = room.tv.average;
    u.uDay.value.copy(day);
    u.uMoon.value.copy(moon);
    u.uCeil.value.set(0xffe4c4).multiplyScalar(v.ceiling * 1.35);
    u.uFloor.value.set(0xffb063).multiplyScalar(v.floor * 1.6);
    u.uBed.value.set(0xff9d52).multiplyScalar(v.bed * 1.25);
    u.uTv.value.copy(screen).multiplyScalar(v.tv * 2.9);
    u.uAmbient.value.set(0x9fb0d8).multiplyScalar(v.amb);

    const dayPower = (v.dayR + v.dayG + v.dayB) / 3;
    hemi.intensity = .22 + dayPower * .55 + v.ceiling * .55 + v.floor * .12 + v.bed * .06 + v.moon * .34;
    hemi.color.set(0x9db2e8).lerp(c(0xfff2e2), Math.min(1, dayPower + v.ceiling + v.floor));
    windowLight.color.copy(day).add(moon); windowLight.intensity = .75;
    frontFill.intensity = dayPower * .35 + v.ceiling * .45 + v.moon * .65;
    ceil.intensity = v.ceiling * 11;
    floor.intensity = v.floor * 5.5;
    bed.intensity = v.bed * 2.2;
    tv.color.copy(screen).lerp(c(0xffffff), .12); tv.intensity = v.tv * (1.2 + 11 * (screen.r + screen.g + screen.b) / 3);

    room.shades.ceiling.emissiveIntensity = v.ceiling * 1.5;
    room.shades.floor.emissiveIntensity = v.floor * 1.2;
    room.shades.bed.emissiveIntensity = v.bed * 1.2;
    room.tvMat.color.copy(room.tvOff).lerp(c(0xffffff), v.tv);
    room.tvMat.map = v.tv > .02 ? room.tv.texture : null;
    room.tvMat.needsUpdate = room.tvMat.userData.had !== !!room.tvMat.map;
    room.tvMat.userData.had = !!room.tvMat.map;
    room.close.value = v.curtains;
    room.sky.uTop.value.setRGB(v.topR, v.topG, v.topB);
    room.sky.uBottom.value.setRGB(v.botR, v.botG, v.botB);
    room.sky.uOrb.value.setRGB(v.orbR, v.orbG, v.orbB);
    room.sky.uHill.value.setRGB(v.hillR, v.hillG, v.hillB);
    room.sky.uStars.value = v.stars;
  }

  function retarget(seconds: number) {
    from = { ...now };
    to = targetValues(state, hour());
    amount = 0;
    sheet.sequence.pause();
    sheet.sequence.position = 0;
    sheet.sequence.play({ rafDriver: driver, rate: 1 / seconds });
  }

  return {
    state,
    // a switch flicks quickly; a change of time of day drifts
    set(changes: Partial<RoomLights>, seconds?: number) {
      const slow = changes.time !== undefined && changes.time !== state.time;
      Object.assign(state, changes);
      retarget(seconds ?? (slow ? 3.5 : 0.7));
    },
    time: () => (state.time === "auto" ? timeFromClock(hour()) : state.time),
    update(dt: number, ms: number) {
      driver.tick(ms);
      for (const k of KEYS) now[k] = from[k] + (to[k] - from[k]) * amount;
      apply(now, dt);
    },
    get busy() { return amount < .999; },
    get values() { return now; },
  };
}

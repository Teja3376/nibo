// NiboAnimationController: every body movement is a Theatre.js sequence; states cross-fade into each other.
import { getProject, types, createRafDriver } from "@theatre/core";

export const PROPS = ["y", "lean", "turn", "squash", "headPitch", "headYaw", "headRoll", "armL", "armR", "armLf", "armRf",
  "legs", "earL", "earR", "tail", "tailTip", "crest", "brow", "browTilt", "lookX", "lookY", "blink",
  "smileShut", "sad", "oo", "wide", "open", "travel"];

// name: [length in seconds, loops, { prop: [[time, value], ...] }]
export const CLIPS = {
  idle: [8, true, {
    y: [[0, 0], [2, .018], [4, 0], [6, .018], [8, 0]], squash: [[0, 0], [2, -.012], [4, 0], [6, -.012], [8, 0]],
    headRoll: [[0, 0], [3, .035], [5.5, -.02], [8, 0]], headYaw: [[0, 0], [2.5, 0], [3, .16], [4.4, .16], [5, 0], [8, 0]],
    lookX: [[0, 0], [2.4, 0], [2.7, .8], [4.4, .8], [4.8, 0], [8, 0]],
    earL: [[0, 0], [5.6, 0], [5.8, .22], [6.05, -.05], [6.3, 0], [8, 0]], earR: [[0, 0], [1, 0], [3, .06], [8, 0]],
    tail: [[0, -.16], [2, .16], [4, -.16], [6, .16], [8, -.16]], tailTip: [[0, 0], [3, .2], [6, -.1], [8, 0]],
    crest: [[0, 0], [2, .05], [4, 0], [6, -.05], [8, 0]] }],
  sit: [9, true, {
    legs: [[0, 1], [9, 1]], squash: [[0, .05], [4.5, .035], [9, .05]], lean: [[0, -.08], [9, -.08]],
    headRoll: [[0, .08], [3, .08], [4, -.05], [7, -.05], [9, .08]], headPitch: [[0, .02], [5, .1], [9, .02]],
    armLf: [[0, .35], [9, .35]], armRf: [[0, .35], [9, .35]], lookX: [[0, -.4], [4, -.4], [4.4, .5], [8, .5], [9, -.4]],
    tail: [[0, .1], [4.5, .35], [9, .1]], earL: [[0, -.12], [6, -.12], [6.2, .1], [6.5, -.12], [9, -.12]], earR: [[0, -.12], [9, -.12]] }],
  typing: [2.4, true, {
    lean: [[0, .12], [2.4, .12]], headPitch: [[0, .2], [1.2, .26], [2.4, .2]], headYaw: [[0, 0], [1.4, .08], [2.4, 0]],
    lookY: [[0, -1], [2.4, -1]], armLf: [[0, 1.05], [.2, .85], [.4, 1.05], [.8, .9], [1, 1.05], [1.5, .85], [1.7, 1.05], [2.4, 1.05]],
    armRf: [[0, .9], [.3, 1.08], [.6, .85], [.9, 1.08], [1.3, .88], [1.9, 1.08], [2.1, .85], [2.4, .9]],
    armL: [[0, -.15], [2.4, -.15]], armR: [[0, -.15], [2.4, -.15]], tail: [[0, -.1], [1.2, .1], [2.4, -.1]] }],
  listening: [5, true, {
    lean: [[0, .1], [5, .1]], headRoll: [[0, .13], [2.5, .09], [5, .13]], headPitch: [[0, -.04], [2.2, -.04], [2.5, .08], [2.8, -.04], [5, -.04]],
    earL: [[0, .24], [2.5, .3], [5, .24]], earR: [[0, .24], [2.5, .18], [5, .24]], brow: [[0, .5], [5, .5]],
    tail: [[0, -.08], [2.5, .08], [5, -.08]], smileShut: [[0, .55], [5, .55]] }],
  thinking: [4, true, {
    headYaw: [[0, -.2], [2, -.28], [4, -.2]], headPitch: [[0, -.16], [4, -.16]], headRoll: [[0, -.12], [2, -.16], [4, -.12]],
    lookX: [[0, -.7], [1.8, -.7], [2.2, .4], [3.4, .4], [4, -.7]], lookY: [[0, 1], [4, 1]], browTilt: [[0, .7], [4, .7]],
    armLf: [[0, 1.25], [4, 1.25]], armL: [[0, .35], [4, .35]], smileShut: [[0, .8], [4, .8]], earR: [[0, -.15], [4, -.15]],
    tailTip: [[0, 0], [1, .4], [2, 0], [3, .4], [4, 0]] }],
  talking: [3.2, true, {
    headPitch: [[0, 0], [.5, .09], [1, -.03], [1.7, .06], [2.4, -.04], [3.2, 0]], headYaw: [[0, 0], [1.1, .12], [2.2, -.1], [3.2, 0]],
    headRoll: [[0, 0], [1.6, .07], [3.2, 0]], y: [[0, 0], [.8, .02], [1.6, 0], [2.4, .02], [3.2, 0]],
    armR: [[0, 0], [.7, .55], [1.4, .25], [2, .05], [3.2, 0]], armRf: [[0, 0], [.7, .4], [2, 0], [3.2, 0]], armL: [[0, 0], [2, 0], [2.5, .35], [3.2, 0]],
    brow: [[0, .1], [1, .6], [2, .1], [3.2, .1]], earL: [[0, .05], [1.6, .16], [3.2, .05]], earR: [[0, .05], [1.6, .16], [3.2, .05]],
    tail: [[0, -.2], [1.6, .2], [3.2, -.2]] }],
  greet: [3.4, false, {
    turn: [[0, -.55], [.55, 0]], headYaw: [[0, -.35], [.4, 0]], lookX: [[0, -1], [.35, 0]], brow: [[0, 0], [.45, .9], [2.6, .6], [3.4, 0]],
    y: [[0, 0], [.7, .05], [1, 0]], headRoll: [[0, 0], [.9, .13], [2.7, .11], [3.4, 0]],
    armL: [[0, 0], [.55, 0], [1, 2.05], [1.3, 1.6], [1.6, 2.1], [1.9, 1.6], [2.2, 2.1], [2.55, 1.9], [3.1, 0]],
    armLf: [[0, 0], [1, .35], [2.55, .35], [3.1, 0]], earL: [[0, 0], [.8, .3], [2.8, .2], [3.4, 0]], earR: [[0, 0], [.8, .3], [2.8, .2], [3.4, 0]],
    tail: [[0, 0], [.8, .35], [1.4, -.35], [2, .35], [2.6, -.35], [3.4, 0]] }],
  happy: [1.6, false, {
    y: [[0, 0], [.15, -.03], [.45, .2], [.7, 0], [.95, .08], [1.2, 0]], squash: [[0, 0], [.15, .1], [.45, -.07], [.7, .09], [.9, 0]],
    headRoll: [[0, 0], [.5, .14], [1.1, -.1], [1.6, 0]], earL: [[0, 0], [.5, .38], [1.6, 0]], earR: [[0, 0], [.5, .38], [1.6, 0]],
    armL: [[0, 0], [.4, .7], [1.2, 0]], armR: [[0, 0], [.4, .7], [1.2, 0]], tail: [[0, 0], [.3, .45], [.6, -.45], [.9, .45], [1.6, 0]], brow: [[0, 0], [.4, .8], [1.6, 0]] }],
  surprised: [1.8, false, {
    y: [[0, 0], [.18, .16], [.45, 0]], lean: [[0, 0], [.18, -.14], [1.2, -.08], [1.8, 0]], brow: [[0, 0], [.15, 1.6], [1.3, 1.4], [1.8, 0]],
    earL: [[0, 0], [.15, .5], [1.3, .4], [1.8, 0]], earR: [[0, 0], [.15, .5], [1.3, .4], [1.8, 0]], oo: [[0, 0], [.15, 1], [1.3, 1], [1.7, 0]],
    armL: [[0, 0], [.2, .8], [1.4, 0]], armR: [[0, 0], [.2, .8], [1.4, 0]], crest: [[0, 0], [.2, .25], [.5, -.18], [.8, .1], [1.2, 0]] }],
  excited: [2, false, {
    y: [[0, 0], [.25, .26], [.5, 0], [.75, .26], [1, 0], [1.25, .16], [1.5, 0]], squash: [[0, .08], [.25, -.08], [.5, .1], [.75, -.08], [1, .1], [1.5, 0]],
    armL: [[0, 0], [.25, 1.8], [.5, 1.2], [.75, 1.8], [1.5, 0]], armR: [[0, 0], [.25, 1.8], [.5, 1.2], [.75, 1.8], [1.5, 0]],
    earL: [[0, 0], [.3, .45], [2, 0]], earR: [[0, 0], [.3, .45], [2, 0]], tail: [[0, 0], [.25, .5], [.5, -.5], [.75, .5], [1, -.5], [2, 0]], open: [[0, 0], [.25, .5], [1.5, 0]] }],
  confused: [2.6, false, {
    headRoll: [[0, 0], [.5, -.3], [2, -.3], [2.6, 0]], browTilt: [[0, 0], [.4, 1.4], [2, 1.4], [2.6, 0]], earL: [[0, 0], [.5, .28], [2.6, 0]],
    earR: [[0, 0], [.5, -.35], [2, -.35], [2.6, 0]], sad: [[0, 0], [.5, .45], [2, .45], [2.6, 0]], armLf: [[0, 0], [.6, .8], [2, .8], [2.6, 0]] }],
  sleepy: [6, true, {
    blink: [[0, .55], [2.4, .65], [3.2, 1], [4.2, .6], [6, .55]], headPitch: [[0, .12], [3.2, .3], [4.2, .1], [6, .12]], headRoll: [[0, .1], [3.2, .16], [6, .1]],
    squash: [[0, .03], [3, .06], [6, .03]], earL: [[0, -.35], [3.2, -.48], [6, -.35]], earR: [[0, -.35], [3.2, -.48], [6, -.35]], smileShut: [[0, .8], [6, .8]], tail: [[0, -.05], [3, .05], [6, -.05]] }],
  sad: [5, true, {
    headPitch: [[0, .22], [2.5, .26], [5, .22]], earL: [[0, -.55], [5, -.55]], earR: [[0, -.55], [5, -.55]], browTilt: [[0, -.9], [5, -.9]],
    brow: [[0, .3], [5, .3]], sad: [[0, 1], [5, 1]], lookY: [[0, -.8], [5, -.8]], tail: [[0, 0], [5, 0]] }],
  watch: [14, true, {
    legs: [[0, 1], [14, 1]], lean: [[0, -.06], [14, -.06]], squash: [[0, .045], [3.5, .03], [7, .045], [10.5, .03], [14, .045]],
    headYaw: [[0, -.34], [6, -.34], [7, -.22], [9, -.36], [14, -.34]], headRoll: [[0, 0], [8, 0], [8.6, .14], [10.5, .12], [11.2, 0], [14, 0]],
    lookX: [[0, -.75], [5, -.55], [7, -.9], [14, -.75]], lookY: [[0, .1], [7, .35], [14, .1]], brow: [[0, 0], [8, 0], [8.5, .9], [10.5, .7], [11.2, 0], [14, 0]],
    armLf: [[0, .4], [14, .4]], armRf: [[0, .4], [14, .4]], earL: [[0, .05], [8, .05], [8.5, .3], [11, .05], [14, .05]], earR: [[0, .05], [8, .05], [8.5, .26], [11, .05], [14, .05]],
    tail: [[0, .1], [5, .3], [9, .05], [14, .1]], smileShut: [[0, .35], [8, .35], [8.5, 0], [11, .35], [14, .35]] }],
  sleep: [7, true, {
    legs: [[0, 1], [7, 1]], blink: [[0, 1], [7, 1]], squash: [[0, .06], [3.5, .115], [7, .06]], lean: [[0, .05], [7, .05]],
    headPitch: [[0, .2], [3.5, .25], [7, .2]], headRoll: [[0, .26], [7, .26]], earL: [[0, -.42], [3.5, -.47], [7, -.42]], earR: [[0, -.42], [3.5, -.47], [7, -.42]],
    smileShut: [[0, .9], [7, .9]], armLf: [[0, .55], [7, .55]], armRf: [[0, .55], [7, .55]] }],
  blink: [.24, false, { blink: [[0, 0], [.08, 1], [.13, 1], [.24, 0]] }],
  hop: [.8, false, {
    travel: [[0, 0], [.16, 0], [.62, 1], [.8, 1]], y: [[0, 0], [.14, -.05], [.4, .42], [.64, 0], [.8, 0]],
    squash: [[0, 0], [.14, .14], [.36, -.09], [.64, .13], [.8, 0]], earL: [[0, 0], [.4, -.25], [.68, .2], [.8, 0]], earR: [[0, 0], [.4, -.25], [.68, .2], [.8, 0]],
    armL: [[0, 0], [.4, .8], [.8, 0]], armR: [[0, 0], [.4, .8], [.8, 0]], crest: [[0, 0], [.4, .2], [.68, -.2], [.8, 0]] }],
};

// Build the project state Theatre Studio would normally export.
export function buildState(clips) {
  const sheetsById = {};
  for (const [name, [length, , tracks]] of Object.entries(clips)) {
    const trackData = {}, trackIdByPropPath = {};
    Object.entries(tracks).forEach(([prop, keys], i) => {
      const id = `${name}-${i}`;
      trackIdByPropPath[JSON.stringify([prop])] = id;
      trackData[id] = { type: "BasicKeyframedTrack", __debugName: prop, keyframes: keys.map(([position, value], k) =>
        ({ id: `${id}-${k}`, position, value, connectedRight: true, handles: [.45, 1, .55, 0], type: "bezier" })) };
    });
    sheetsById[name] = { staticOverrides: { byObject: {} },
      sequence: { type: "PositionalSequence", length, subUnitsPerUnit: 30, tracksByObject: { pose: { trackData, trackIdByPropPath } } } };
  }
  return { definitionVersion: "0.4.0", revisionHistory: ["nibo-1"], sheetsById };
}

export async function createAnimator() {
  const driver = createRafDriver({ name: "nibo" });
  const project = getProject("Nibo Life", { state: buildState(CLIPS) });
  await project.ready;
  const config = Object.fromEntries(PROPS.map((p) => [p, types.number(0)]));
  const clips = {};
  for (const [name, [length, loops]] of Object.entries(CLIPS)) {
    const sheet = project.sheet(name);
    const object = sheet.object("pose", config);
    const clip = { sheet, length, loops, values: {} };
    object.onValuesChange((v) => { clip.values = v; }, driver);
    clips[name] = clip;
  }
  const pose = Object.fromEntries(PROPS.map((p) => [p, 0]));
  let hopDone = true, base = "idle", oneShot = null, blinking = false, nextBlink = 2.5, clock = 0;

  function start(name) {
    const c = clips[name];
    c.sheet.sequence.position = 0;
    return c.sheet.sequence.play({ iterationCount: c.loops ? Infinity : 1, rafDriver: driver });
  }
  const stop = (name) => clips[name].sheet.sequence.pause();
  start(base);

  return {
    pose,
    get state() { return oneShot || base; },
    // a looping state, or a one-off gesture that falls back to the state underneath
    set(name) {
      if (CLIPS[name][1]) {
        if (name !== base) { stop(base); base = name; start(base); }
        if (oneShot) { stop(oneShot); oneShot = null; }
      } else {
        if (oneShot) stop(oneShot);
        oneShot = name;
        start(name).then((done) => { if (done && oneShot === name) oneShot = null; });
      }
    },
    cancel() { if (oneShot) { stop(oneShot); oneShot = null; } },
    hop() { stop("hop"); hopDone = false; return start("hop").then((done) => { if (done) hopDone = true; }); },
    get hopDone() { return hopDone; },
    update(dt, ms) {
      clock += dt;
      driver.tick(ms);
      if (clock > nextBlink && !blinking && base !== "sleepy" && base !== "sleep") {
        blinking = true;
        nextBlink = clock + 2.6 + Math.random() * 3.4;
        start("blink").then(() => { blinking = false; });
      }
      const source = clips[oneShot || base].values, k = 1 - Math.exp(-dt * 11);
      const hopping = clips.hop.sheet.sequence.position > 0 && clips.hop.sheet.sequence.position < .8;
      for (const p of PROPS) {
        let target = source[p] || 0;
        if (hopping && clips.hop.values[p]) target += clips.hop.values[p];
        pose[p] += (target - pose[p]) * k;
      }
      if (blinking) pose.blink = Math.max(pose.blink, clips.blink.values.blink || 0);
      pose.travel = clips.hop.values.travel || 0;
    },
  };
}

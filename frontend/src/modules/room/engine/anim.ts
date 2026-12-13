// NiboAnimationController: every body movement is a Theatre.js sequence; states cross-fade into each other.
import { types, createRafDriver } from "@theatre/core";

import { timelines } from "./theatre";

export const PROPS = ["y", "lean", "turn", "squash", "headPitch", "headYaw", "headRoll", "armL", "armR", "armLf", "armRf",
  "legs", "earL", "earR", "tail", "tailTip", "crest", "brow", "browTilt", "lookX", "lookY", "blink",
  "smileShut", "sad", "oo", "wide", "open", "travel", "stepL", "stepR", "sway", "tuck", "tipL", "tipR"] as const;
export type Prop = (typeof PROPS)[number];
export type Pose = Record<Prop, number>;
type Tracks = Partial<Record<Prop, [number, number][]>>;
type ClipDef = [length: number, loops: boolean, tracks: Tracks];

// name: [length in seconds, loops, { prop: [[time, value], ...] }]
const DEFS = {
  idle: [24, true, {
    y: [[0, 0], [2, .018], [4, 0], [6, .018], [8, 0], [10, .018], [12, 0], [14, .018], [16, 0], [18, .03], [20, 0], [22, .018], [24, 0]],
    squash: [[0, 0], [2, -.012], [4, 0], [6, -.012], [8, 0], [10, -.012], [12, 0], [16, 0], [18, -.05], [20, 0], [22, -.012], [24, 0]],
    // mouth: calm and closed most of the time, a smile now and then, one yawn
    smileShut: [[0, .85], [4.4, .85], [5, 0], [7.4, 0], [8, .85], [16.2, .85], [16.8, 0], [19.8, 0], [20.4, .85], [24, .85]],
    open: [[0, 0], [16.6, 0], [17.4, 1], [18.8, 1], [19.6, 0], [24, 0]], oo: [[0, 0], [16.6, 0], [17.4, .55], [18.8, .55], [19.6, 0], [24, 0]],
    blink: [[0, 0], [16.9, 0], [17.6, .8], [18.8, .8], [19.6, 0], [24, 0]],
    headPitch: [[0, 0], [16.4, 0], [17.6, -.2], [18.8, -.2], [20, .05], [21, 0], [24, 0]],
    // curious: tilts its head at something, one brow up
    headRoll: [[0, 0], [3, .035], [5.5, .06], [8, 0], [10.6, 0], [11.4, .22], [13.4, .2], [14.2, 0], [24, 0]],
    browTilt: [[0, 0], [10.6, 0], [11.4, 1.1], [13.4, 1.0], [14.2, 0], [24, 0]],
    brow: [[0, 0], [4.8, 0], [5.4, .5], [7.4, .4], [8, 0], [24, 0]],
    headYaw: [[0, 0], [2.5, 0], [3, .18], [4.2, .18], [4.8, 0], [8.6, 0], [9.4, -.24], [10.4, -.24], [11.2, 0], [20.6, 0], [21.4, -.14], [22.6, .14], [23.4, 0], [24, 0]],
    lookX: [[0, 0], [2.4, 0], [2.7, .8], [4.2, .8], [4.6, 0], [8.5, 0], [9, -1], [10.6, -1], [11.2, .5], [13.4, .5], [14, 0], [24, 0]],
    lookY: [[0, 0], [11.2, 0], [11.6, .8], [13.4, .8], [14, 0], [24, 0]],
    armLf: [[0, 0], [16.6, 0], [17.4, .9], [18.8, .9], [19.8, 0], [24, 0]], armL: [[0, 0], [16.6, 0], [17.4, .8], [18.8, .8], [19.8, 0], [24, 0]],
    earL: [[0, 0], [5.6, 0], [5.8, .22], [6.05, -.05], [6.3, 0], [11.4, .3], [13.4, .25], [14.2, 0], [17.4, -.25], [19.6, 0], [24, 0]],
    earR: [[0, 0], [1, 0], [3, .06], [11.4, -.2], [13.4, -.18], [14.2, 0], [17.4, -.25], [19.6, 0], [24, 0]],
    tipL: [[0, 0], [5.8, .2], [6.3, 0], [17.4, -.35], [19.8, 0], [24, 0]], tipR: [[0, 0], [11.4, -.4], [13.4, -.35], [14.2, 0], [17.4, -.35], [19.8, 0], [24, 0]],
    tail: [[0, -.16], [3, .16], [6, -.16], [9, .16], [12, -.16], [15, .16], [18, -.16], [21, .16], [24, -.16]],
    tailTip: [[0, 0], [3, .2], [6, -.1], [12, .3], [15, 0], [24, 0]],
    crest: [[0, 0], [2, .05], [4, 0], [6, -.05], [8, 0], [24, 0]] }],
  sit: [9, true, {
    legs: [[0, 1], [9, 1]], squash: [[0, .05], [4.5, .035], [9, .05]], lean: [[0, -.08], [9, -.08]],
    headRoll: [[0, .08], [3, .08], [4, -.05], [7, -.05], [9, .08]], headPitch: [[0, .02], [5, .1], [9, .02]],
    armLf: [[0, .35], [9, .35]], armRf: [[0, .35], [9, .35]], lookX: [[0, -.4], [4, -.4], [4.4, .5], [8, .5], [9, -.4]],
    tail: [[0, .1], [4.5, .35], [9, .1]], earL: [[0, -.12], [6, -.12], [6.2, .1], [6.5, -.12], [9, -.12]], earR: [[0, -.12], [9, -.12]] }],
  typing: [2.4, true, {
    legs: [[0, 1], [2.4, 1]],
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
  walk: [.8, true, {
    stepL: [[0, .62], [.4, -.62], [.8, .62]], stepR: [[0, -.62], [.4, .62], [.8, -.62]],
    sway: [[0, .075], [.4, -.075], [.8, .075]], y: [[0, 0], [.2, .075], [.4, 0], [.6, .075], [.8, 0]],
    squash: [[0, .025], [.2, -.015], [.4, .025], [.6, -.015], [.8, .025]], lean: [[0, .09], [.8, .09]],
    armLf: [[0, -.45], [.4, .5], [.8, -.45]], armRf: [[0, .5], [.4, -.45], [.8, .5]], headRoll: [[0, -.04], [.4, .04], [.8, -.04]],
    earL: [[0, 1.12], [.2, 1.0], [.4, 1.12], [.6, 1.0], [.8, 1.12]], earR: [[0, 1.12], [.2, 1.0], [.4, 1.12], [.6, 1.0], [.8, 1.12]], // perked up, so they pass the TV and lamps
    tail: [[0, -.22], [.4, .22], [.8, -.22]], crest: [[0, -.08], [.4, .08], [.8, -.08]] }],
  // the arms that hold the glass or cookie are placed by world.ts; armRf here says when to lift
  drink: [6, true, {
    armRf: [[0, .4], [.8, .4], [1.5, 1.15], [3.8, 1.15], [4.5, .4], [6, .4]],
    headPitch: [[0, .06], [1.5, -.06], [2.2, -.2], [3.6, -.24], [4.4, .04], [6, .06]],
    blink: [[0, 0], [1.6, 0], [2.0, 1], [3.7, 1], [4.1, 0], [6, 0]],
    oo: [[0, 0], [1.3, 0], [1.6, .7], [3.8, .7], [4.2, 0], [6, 0]],
    // gulp, gulp, gulp, then a happy "ahh"
    squash: [[0, 0], [2.2, 0], [2.4, .03], [2.6, 0], [2.9, .03], [3.1, 0], [3.4, .03], [3.6, 0], [6, 0]],
    open: [[0, 0], [4.3, 0], [4.6, .6], [5.2, .4], [5.7, 0], [6, 0]], brow: [[0, 0], [4.3, 0], [4.7, .8], [5.6, .3], [6, 0]],
    y: [[0, 0], [4.5, 0], [4.8, .05], [5.1, 0], [6, 0]], earL: [[0, 0], [4.6, .3], [6, 0]], earR: [[0, 0], [4.6, .3], [6, 0]], tail: [[0, -.15], [3, .15], [6, -.15]] }],
  eat: [4, true, {
    armRf: [[0, .4], [.6, 1.15], [1.1, 1.15], [1.7, .55], [4, .4]],
    open: [[0, 0], [.6, .75], [1.05, 0], [4, 0]], smileShut: [[0, 0], [1.1, 0], [1.3, 1], [1.6, .2], [1.9, 1], [2.2, .2], [2.5, 1], [2.8, .2], [3.1, .9], [3.6, 0], [4, 0]],
    headRoll: [[0, 0], [1.6, .1], [2.5, -.08], [3.4, 0], [4, 0]], blink: [[0, 0], [1.9, 0], [2.3, .75], [3.0, .75], [3.4, 0], [4, 0]],
    squash: [[0, 0], [1.3, .03], [1.6, 0], [1.9, .03], [2.2, 0], [2.5, .03], [4, 0]], tail: [[0, -.2], [1, .2], [2, -.2], [3, .2], [4, -.2]] }],
  doze: [6, true, {
    blink: [[0, 1], [6, 1]], squash: [[0, 0], [3, .055], [6, 0]], headRoll: [[0, .2], [3, .25], [6, .2]], headPitch: [[0, .12], [3, .18], [6, .12]],
    earL: [[0, -.3], [3, -.36], [6, -.3]], earR: [[0, -.3], [3, -.36], [6, -.3]], tipL: [[0, -.7], [3, -.8], [6, -.7]], tipR: [[0, -.7], [3, -.8], [6, -.7]], smileShut: [[0, .9], [6, .9]],
    armLf: [[0, .25], [6, .25]], armRf: [[0, .25], [6, .25]], tail: [[0, -.1], [3, .1], [6, -.1]], crest: [[0, .05], [3, -.05], [6, .05]] }],
  together: [12, true, {
    legs: [[0, 1], [12, 1]], y: [[0, -.09], [12, -.09]], squash: [[0, .04], [3, .02], [6, .04], [9, .02], [12, .04]],
    // watches, then turns round to share the moment with you
    turn: [[0, 0], [6.4, 0], [7.2, .75], [9.2, .75], [10, 0], [12, 0]], headYaw: [[0, 0], [6.4, 0], [7.2, 1.0], [9.2, 1.0], [10, 0], [12, 0]],
    headRoll: [[0, 0], [3, .08], [4.5, 0], [7.4, .14], [9.2, .1], [10, 0], [12, 0]], brow: [[0, 0], [7, 0], [7.6, .9], [9.4, .5], [10, 0], [12, 0]],
    armLf: [[0, .35], [12, .35]], armRf: [[0, .35], [12, .35]], earL: [[0, .1], [7.3, .35], [10, .1], [12, .1]], earR: [[0, .1], [7.3, .35], [10, .1], [12, .1]],
    tail: [[0, -.25], [3, .25], [6, -.25], [9, .25], [12, -.25]] }],
  study: [10, true, {
    legs: [[0, 1], [10, 1]], lean: [[0, .16], [10, .16]], headPitch: [[0, .3], [4, .34], [5, -.12], [6.4, -.14], [7.2, .3], [10, .3]],
    headRoll: [[0, 0], [4.6, 0], [5.4, .16], [6.4, .16], [7.2, 0], [10, 0]], lookY: [[0, -1], [4.8, -1], [5.2, 1], [6.6, 1], [7, -1], [10, -1]],
    lookX: [[0, -.5], [1.8, .5], [2, -.5], [3.8, .5], [4, -.5], [10, -.5]], brow: [[0, 0], [5, .7], [6.6, .5], [7.2, 0], [10, 0]],
    armLf: [[0, .95], [8.2, .95], [8.6, 1.35], [9.1, .95], [10, .95]], armL: [[0, -.1], [8.2, -.1], [8.6, .4], [9.1, -.1], [10, -.1]], armRf: [[0, .95], [10, .95]],
    smileShut: [[0, .7], [10, .7]], tail: [[0, -.08], [5, .08], [10, -.08]], earL: [[0, -.05], [5, .15], [7, -.05], [10, -.05]] }],
  sleep: [7, true, {
    legs: [[0, .5], [7, .5]], blink: [[0, 1], [7, 1]], squash: [[0, .01], [3.5, .06], [7, .01]],
    headPitch: [[0, .16], [3.5, .2], [7, .16]], headRoll: [[0, .06], [7, .06]], // the body leans back, so each ear droops its own way: upper one over the cover, lower one flat on the pillow
    earL: [[0, -.72], [3.5, -.76], [7, -.72]], earR: [[0, .1], [3.5, .06], [7, .1]],
    tipL: [[0, -.95], [3.5, -1.0], [7, -.95]], tipR: [[0, -1.15], [3.5, -1.2], [7, -1.15]],
    smileShut: [[0, .85], [7, .85]], armLf: [[0, .42], [3.5, .45], [7, .42]], armRf: [[0, .38], [7, .38]], armL: [[0, -.32], [7, -.32]], armR: [[0, -.32], [7, -.32]], tuck: [[0, 1], [7, 1]] }],
  // the opening: head down and eyes shut, then it notices you (see opening.ts)
  wake: [3.5, false, {
    legs: [[0, 1], [3.5, 1]], y: [[0, -.09], [3.5, -.09]], squash: [[0, .05], [.9, 0], [1.6, .03], [2.4, 0], [3.5, 0]],
    headPitch: [[0, .34], [.2, .34], [1.2, -.02], [3.5, 0]], headRoll: [[0, .18], [1.2, 0], [1.6, 0], [2.1, .17], [2.8, .14], [3.5, .02]],
    blink: [[0, 1], [1.2, 1], [1.55, 0], [1.9, 0], [1.98, 1], [2.1, 0], [3.5, 0]], lookY: [[0, -.8], [1.2, -.8], [1.7, 0], [3.5, 0]],
    earL: [[0, -.4], [.6, -.4], [1, .18], [1.3, 0], [1.9, 0], [2.2, .34], [2.7, .12], [3.5, 0]],
    earR: [[0, -.4], [.7, -.4], [1.15, .14], [1.45, 0], [2, 0], [2.35, .26], [2.8, .1], [3.5, 0]],
    tipL: [[0, -.7], [1.2, 0], [3.5, 0]], tipR: [[0, -.7], [1.3, 0], [3.5, 0]],
    tail: [[0, -.1], [.8, .15], [1.5, -.15], [2.2, .38], [2.6, -.38], [3, .38], [3.5, 0]], crest: [[0, .06], [1, -.1], [1.4, .14], [1.8, 0], [3.5, 0]],
    brow: [[0, 0], [1.6, 0], [2.1, .9], [2.9, .6], [3.5, .2]], smileShut: [[0, .9], [2.4, .9], [2.8, 0], [3.5, 0]], open: [[0, 0], [2.4, 0], [2.9, .45], [3.5, .3]],
    armLf: [[0, .25], [3.5, .35]], armRf: [[0, .25], [3.5, .35]] }],
  blink: [.24, false, { blink: [[0, 0], [.08, 1], [.13, 1], [.24, 0]] }],
  hop: [.8, false, {
    travel: [[0, 0], [.16, 0], [.62, 1], [.8, 1]], y: [[0, 0], [.14, -.05], [.4, .42], [.64, 0], [.8, 0]],
    squash: [[0, 0], [.14, .14], [.36, -.09], [.64, .13], [.8, 0]], earL: [[0, 0], [.4, -.25], [.68, .2], [.8, 0]], earR: [[0, 0], [.4, -.25], [.68, .2], [.8, 0]],
    armL: [[0, 0], [.4, .8], [.8, 0]], armR: [[0, 0], [.4, .8], [.8, 0]], crest: [[0, 0], [.4, .2], [.68, -.2], [.8, 0]] }],
};

export type Clip = keyof typeof DEFS;
export const CLIPS = DEFS as unknown as Record<Clip, ClipDef>;

// Build the project state Theatre Studio would normally export.
export function buildState(clips: Record<string, ClipDef>) {
  const sheetsById: Record<string, unknown> = {};
  for (const [name, [length, , tracks]] of Object.entries(clips)) {
    const trackData: Record<string, unknown> = {}, trackIdByPropPath: Record<string, string> = {};
    (Object.entries(tracks) as [string, [number, number][]][]).forEach(([prop, keys], i) => {
      const id = `${name}-${i}`;
      trackIdByPropPath[JSON.stringify([prop])] = id;
      trackData[id] = { type: "BasicKeyframedTrack", __debugName: prop, keyframes: (keys as [number, number][]).map(([position, value], k) =>
        ({ id: `${id}-${k}`, position, value, connectedRight: true, handles: [.45, 1, .55, 0], type: "bezier" })) };
    });
    sheetsById[name] = { staticOverrides: { byObject: {} },
      sequence: { type: "PositionalSequence", length, subUnitsPerUnit: 30, tracksByObject: { pose: { trackData, trackIdByPropPath } } } };
  }
  return { definitionVersion: "0.4.0", revisionHistory: ["nibo-1"], sheetsById };
}

// `instance` keeps a second animator (the game) from taking over the room's sequences: on web they share one page
export async function createAnimator(instance?: string) {
  const driver = createRafDriver({ name: "nibo" });
  const project = timelines("Nibo Life", buildState(CLIPS));
  await project.ready;
  const config = Object.fromEntries(PROPS.map((p) => [p, types.number(0)])) as Record<Prop, ReturnType<typeof types.number>>;
  type Running = { sheet: ReturnType<typeof project.sheet>; length: number; loops: boolean; values: Partial<Pose> };
  const clips = {} as Record<Clip | "hop" | "blink", Running>;
  for (const [name, [length, loops]] of Object.entries(CLIPS) as [Clip, ClipDef][]) {
    const sheet = project.sheet(name, instance);
    const object = sheet.object("pose", config);
    const clip: Running = { sheet, length, loops, values: {} };
    object.onValuesChange((v) => { clip.values = v; }, driver);
    clips[name] = clip;
  }
  const pose = Object.fromEntries(PROPS.map((p) => [p, 0])) as Pose;
  let hopDone = true, base: Clip = "idle", oneShot: Clip | null = null, blinking = false, nextBlink = 2.5, clock = 0;

  function start(name: Clip) {
    const c = clips[name];
    c.sheet.sequence.position = 0;
    return c.sheet.sequence.play({ iterationCount: c.loops ? Infinity : 1, rafDriver: driver });
  }
  const stop = (name: Clip) => clips[name].sheet.sequence.pause();
  start(base);

  return {
    pose,
    get state() { return oneShot || base; },
    // a looping state, or a one-off gesture that falls back to the state underneath
    set(name: Clip) {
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
    update(dt: number, ms: number) {
      dt = Math.max(0, dt); // a first frame can report time running backwards, which would fling the pose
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

// Runs the scene: loads everything, moves Nibo between activities and draws frames.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import type { GameId } from '@/modules/game/constants/games';
import type { NiboActivity, NiboEmotion, NiboState, RoomLights, RoomThing, Speech } from '@/types/character';
import { mouthAt, visemes, type Mouth } from '@/modules/voice/visemes';

import { lightA, lightB, roomGlb } from '../assets/room';
import { niboGlb } from '../assets/nibo';
import { createAnimator, type Clip } from './anim';
import { createCards } from './cards';
import { loadCharacter } from './character';
import { createLighting } from './lighting';
import { thingAt } from './hotspots';
import { brandOpacity, darkness, ENTER_AT, LAMPS, OPENING_MS, WAKE_AT } from './opening';
import { loadRoom } from './room';
import { createSheet, LYING_POSITION, LYING_ROTATION } from './sleeping';
import { createStage, route, SCALE, SPOTS, type Leg, type SpotName } from './scene';

export interface WorldProps {
  state: NiboState;
  activity: NiboActivity;
  emotion: NiboEmotion | null;
  lights: RoomLights;
  speech: Speech | null;
  paused?: boolean;
  /** sitting beside Nibo to watch TV: the camera moves with you */
  together?: boolean;
  /** a tapped game card: Nibo goes and picks it up */
  fetching?: GameId | null;
  /** share of the screen covered by the keyboard: the view slides so Nibo stays visible */
  lift?: number;
}
export interface World {
  update: (props: WorldProps) => void;
  dispose: () => void;
}

const ACTIVITY: Record<NiboActivity, [SpotName, Clip]> = { idle: ['center', 'idle'], relax: ['sofa', 'sit'], watch: ['sofa', 'watch'], work: ['desk', 'typing'], study: ['desk', 'study'], sleep: ['bed', 'sleep'], drink: ['table', 'drink'], eat: ['table', 'eat'] };
const GESTURE: Partial<Record<NiboEmotion, Clip>> = { happy: 'happy', excited: 'excited', confused: 'confused' };
interface Pose { p: THREE.Vector3; yaw: number }

export interface WorldHooks {
  onTapNibo: () => void;
  onTapThing: (thing: RoomThing) => void;
  /** Nibo is holding the card it was sent for */
  onPicked: () => void;
  /** Nibo is on screen in 3D, asleep, while the room is still being built. */
  onPreview: () => void;
  /** The floating z's, moved above Nibo's head whenever it sleeps. */
  zzz: HTMLElement;
  /** Set for the first launch only: the dark cover and the wordmark the opening fades. */
  opening?: { cover: HTMLElement; brand: HTMLElement; onDone: () => void };
}

export async function createWorld(canvas: HTMLCanvasElement, { onTapNibo, onTapThing, onPicked, onPreview, zzz, opening }: WorldHooks): Promise<World> {
  const stage = createStage(canvas);
  const size = () => stage.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  const head = new THREE.Vector3();
  const placeZzz = (root: THREE.Object3D | null) => {
    zzz.style.display = root ? 'block' : 'none';
    if (!root) return;
    head.set(0.45, 2.5, 0).applyQuaternion(root.quaternion).multiplyScalar(root.scale.x).add(root.position).project(stage.camera);
    zzz.style.left = `${(head.x / 2 + 0.5) * 100}%`;
    zzz.style.top = `${(0.5 - head.y / 2) * 100}%`;
  };

  // the room is built out of sight, at the same time as Nibo
  const walls = new THREE.Group();
  walls.visible = false;
  stage.scene.add(walls);
  const building = loadRoom(roomGlb, [lightA, lightB], walls);
  const [nibo, anim] = await Promise.all([loadCharacter(niboGlb), createAnimator()]);
  stage.scene.add(nibo.root);
  nibo.root.position.copy(SPOTS.center.p);
  nibo.root.scale.setScalar(SCALE);

  // the real character, dozing, until the room is ready
  const nightLights = [new THREE.HemisphereLight(0xcdd8ff, 0x4a372c, 1.5), new THREE.DirectionalLight(0xfff0dc, 1.4)];
  nightLights[1].position.set(-2, 4, 4);
  stage.scene.add(...nightLights);
  anim.set('doze');
  size();
  let previewing = true;
  let before = performance.now();
  const doze = (ms: number) => {
    if (!previewing) return;
    anim.update(Math.min(0.05, (ms - before) / 1000), ms);
    before = ms;
    nibo.apply(anim.pose, null, 0);
    placeZzz(nibo.root);
    stage.renderer.render(stage.scene, stage.camera);
    requestAnimationFrame(doze);
  };
  requestAnimationFrame(doze);
  onPreview();

  const room = await building;
  const lights = await createLighting(stage.scene, room);
  previewing = false;
  stage.scene.remove(...nightLights);
  walls.visible = true;
  // the opening keeps Nibo dozing until its own cue
  if (!opening) anim.set('idle');

  const cloth = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const sheet = createSheet();
  const book = new THREE.Group();
  for (const side of [-1, 1]) {
    const page = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.018, 0.17, 2, 0.006), cloth(0xf4efe2));
    page.position.z = side * 0.088;
    page.rotation.x = side * 0.14;
    book.add(page);
  }
  book.position.set(1.9, 0.84, -1.28);
  book.visible = false;
  stage.scene.add(sheet.mesh, book);

  // the glass and the cookie wait on the coffee table, and come up to the mouth when used
  const glass = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.17, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.55, roughness: 0.05, side: THREE.DoubleSide }));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x3fa9ee, transparent: true, opacity: 0.92, roughness: 0.1 }));
  water.position.y = -0.025;
  glass.add(cup, water);
  const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24), cloth(0xc98c4e));
  for (const [x, z] of [[0.03, 0.02], [-0.035, 0.01], [0, -0.04]]) {
    const chip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), cloth(0x4a2c1c));
    chip.position.set(x, 0.017, z);
    cookie.add(chip);
  }
  glass.scale.setScalar(1.45);
  const GLASS_REST = new THREE.Vector3(-0.02, 0.5, 0.55), COOKIE_REST = new THREE.Vector3(0.32, 0.43, 0.46);
  glass.position.copy(GLASS_REST);
  cookie.position.copy(COOKIE_REST);
  stage.scene.add(glass, cookie);
  const mouthPoint = new THREE.Vector3();
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.13, 0.7, 4, 0.065), cloth(0xb4654a));
  seat.position.set(SPOTS.cushion.p.x, 0.07, SPOTS.cushion.p.z);
  seat.visible = false;
  stage.scene.add(seat);
  let lie = 0; // how far Nibo has settled into bed
  let pull = 0; // how far it has drawn the sheet up
  let hold = 0; // how far the glass or cookie has been picked up
  const cards = createCards();
  for (const card of cards) stage.scene.add(card.group);
  let carry = 0; // how far the chosen card has come up off the floor
  let delivered = false;

  const here: Pose = { p: SPOTS.center.p.clone(), yaw: 0 };
  let spot: SpotName = 'center';
  let queue: Leg[] = [];
  let from: Pose | null = null;
  let to: (Pose & { hop: boolean }) | null = null;
  let after: Clip = 'idle'; // what to do once it has arrived
  let props: WorldProps | null = null;
  let speaking: { start: number; track: ReturnType<typeof visemes> } | null = null;
  let mouth: Mouth | null = null;
  let lifted = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // first launch: `intro` counts milliseconds while it plays, then stays null
  let intro: number | null = opening ? 0 : null;
  let lampsLit = 0, woke = false, entering = false, interrupted = false;
  if (opening) {
    // always a moonlit evening for the first hello; the real time of day drifts back as the app arrives
    lights.set({ ceiling: false, floor: false, bed: false, tv: false, time: 'night' }, 0.01);
    stage.look('opening');
    for (const card of cards) card.group.visible = false;
  }
  const enter = () => {
    entering = true;
    anim.set('idle');
    stage.look('room');
    for (const card of cards) card.group.visible = true;
    if (props) lights.set(props.lights, 1.6);
  };
  const finish = () => {
    if (intro === null || !opening) return;
    if (!entering) enter();
    intro = null;
    opening.cover.style.opacity = opening.brand.style.opacity = '0';
    opening.onDone();
  };
  const direct = (ms: number) => {
    if (!opening) return;
    opening.cover.style.opacity = String(darkness(ms));
    // reduced motion: the room simply fades in
    if (still) { if (ms >= WAKE_AT) finish(); return; }
    opening.brand.style.opacity = String(brandOpacity(ms));
    while (lampsLit < LAMPS.length && ms >= LAMPS[lampsLit].at) lights.set({ [LAMPS[lampsLit++].light]: true }, 0.8);
    if (!woke && ms >= WAKE_AT) { woke = true; anim.set('idle'); anim.set('wake'); }
    if (!entering && ms >= ENTER_AT) enter();
    if (ms >= OPENING_MS) finish();
  };

  const snap = (pose: Pose) => { here.p.copy(pose.p); here.yaw = pose.yaw; };
  const nextLeg = () => {
    const leg = queue.shift();
    if (!leg) {
      from = to = null;
      anim.set(after);
      return;
    }
    from = { p: here.p.clone(), yaw: here.yaw };
    const heading = Math.atan2(leg.p.x - from.p.x, leg.p.z - from.p.z);
    to = { p: leg.p, hop: leg.hop, yaw: queue.length ? heading : SPOTS[spot].yaw };
    if (leg.hop) { anim.set(after); void anim.hop(); }
    else anim.set('walk');
  };
  const moveTo = (name: SpotName) => {
    if (name === spot) return;
    const legs = route(spot, name);
    spot = name;
    if (still) { queue = []; from = to = null; snap({ p: SPOTS[name].p, yaw: SPOTS[name].yaw }); return; }
    queue = legs;
    nextLeg();
  };
  // the animation to play now, or on arrival
  const perform = (clip: Clip) => {
    after = clip;
    if (!to) anim.set(clip);
  };

  const update = (next: WorldProps) => {
    const before = props;
    props = next;
    // the opening owns the room until it ends; the first change afterwards is treated as new
    if (intro !== null) { props = next; return; }
    if (!before || JSON.stringify(before.lights) !== JSON.stringify(next.lights)) lights.set(next.lights, before ? undefined : opening ? 0.7 : 0.01);
    if (next.speech?.id !== before?.speech?.id) speaking = next.speech ? { start: performance.now(), track: visemes(next.speech.text) } : null;
    const together = !!next.together && next.activity === 'watch';
    // the camera drifts to wherever Nibo is busy, and comes back when it is with you
    const calmly = next.state === 'idle';
    stage.look(together ? 'tv' : calmly && next.activity === 'sleep' ? 'bed' : calmly && (next.activity === 'study' || next.activity === 'work') ? 'desk' : 'room');
    seat.visible = together;
    if (before && before.state === next.state && before.activity === next.activity && before.together === next.together && before.fetching === next.fetching) return;
    if (next.fetching && next.state === 'idle') {
      delivered = false;
      after = 'idle';
      moveTo('cards');
      perform('idle');
      return;
    }
    if (next.state === 'idle') {
      const [place, clip]: [SpotName, Clip] = together ? ['cushion', 'together'] : ACTIVITY[next.activity];
      const wanted: Clip = next.emotion === 'sad' && next.activity === 'idle' ? 'sad' : clip;
      after = wanted;
      moveTo(place);
      perform(wanted);
      return;
    }
    const wanted: Clip = next.state === 'greeting' ? 'greet' : next.state === 'speaking' ? 'talking' : next.state;
    after = wanted;
    moveTo('center');
    perform(wanted);
    const gesture = next.state === 'speaking' && next.emotion ? GESTURE[next.emotion] : undefined;
    if (gesture && !to) anim.set(gesture);
  };

  const resize = size;
  const tap = (e: PointerEvent) => {
    if (intro !== null) return finish(); // a tap skips the opening
    const r = canvas.getBoundingClientRect();
    stage.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    // Nibo first: wherever it is, touching it calls it over
    const middle = new THREE.Vector3(0, 1.3 * SCALE, 0).applyQuaternion(nibo.root.quaternion).add(nibo.root.position);
    if (stage.ray.ray.distanceToPoint(middle) < 0.8 * SCALE) {
      anim.set('happy');
      onTapNibo();
      return;
    }
    const thing = thingAt(stage.ray.ray);
    if (thing) onTapThing(thing);
  };
  addEventListener('resize', resize);
  canvas.addEventListener('pointerup', tap);
  resize();

  let last = performance.now();
  let handle = 0;
  let gliding = false; // the camera is between two views
  // 60 fps while something happens, 30 when calm, nothing while hidden
  const frame = (ms: number) => {
    handle = requestAnimationFrame(frame);
    if (document.hidden || props?.paused) { last = ms; interrupted = intro !== null && intro > 0; return; }
    const asleep = !to && spot === 'bed' && props?.activity === 'sleep' && props.state === 'idle';
    const busy = gliding || Math.abs((props?.lift ?? 0) * 0.72 - lifted) > 0.001 || Math.abs((asleep ? 1 : 0) - lie) > 0.005 || Math.abs((asleep ? 1 : 0) - pull) > 0.005 || (hold > 0.005 && hold < 0.995) || !!to || lights.busy || !!speaking || !!props?.fetching || intro !== null || (props && props.state !== 'idle');
    if (!busy && ms - last < 31) return;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    const want = (props?.lift ?? 0) * 0.72;
    if (Math.abs(want - lifted) > 0.001) {
      lifted += (want - lifted) * (still ? 1 : 1 - Math.exp(-dt * 12));
      const w = canvas.clientWidth, h = canvas.clientHeight;
      stage.camera.setViewOffset(w, h, 0, h * lifted, w, h);
    }
    // left mid-way: come back to the room, never replay
    if (intro !== null) { intro = interrupted ? OPENING_MS : intro + dt * 1000; direct(intro); }
    gliding = stage.glide(still ? 1 : dt);
    anim.update(dt, ms);
    lights.update(dt, ms);
    if (to && from) {
      if (to.hop) {
        const t = anim.pose.travel;
        here.p.lerpVectors(from.p, to.p, t);
        here.yaw = THREE.MathUtils.lerp(from.yaw, to.yaw, t);
        if (anim.hopDone) { snap(to); nextLeg(); }
      } else {
        const gap = to.p.clone().sub(here.p);
        const step = 1.15 * dt;
        // turn the short way round toward where it is heading
        const heading = gap.lengthSq() > 0.02 ? Math.atan2(gap.x, gap.z) : to.yaw;
        here.yaw += Math.atan2(Math.sin(heading - here.yaw), Math.cos(heading - here.yaw)) * (1 - Math.exp(-dt * 8));
        if (gap.length() <= step) { here.p.copy(to.p); if (!queue.length) here.yaw = to.yaw; nextLeg(); }
        else here.p.addScaledVector(gap.normalize(), step);
      }
    }
    nibo.root.position.copy(here.p);
    nibo.root.scale.setScalar(SCALE * (1 - lie * 0.12));
    if (speaking) {
      const want = mouthAt(speaking.track, performance.now() - speaking.start);
      const k = 1 - Math.exp(-dt * 28);
      mouth = mouth ?? {};
      for (const key of ['closed', 'open', 'oo', 'wide'] as const) mouth[key] = (mouth[key] ?? 0) + ((want[key] ?? 0) - (mouth[key] ?? 0)) * k;
    } else mouth = null;
    // in bed: first settle down, then reach for the sheet and draw it up, eyes still open
    const pulling = asleep && lie > 0.9;
    pull = still ? (asleep ? 1 : 0) : THREE.MathUtils.clamp(pull + (pulling ? dt / 1.6 : asleep ? 0 : -dt * 2.5), 0, 1);
    const pose = { ...anim.pose };
    if (asleep && pull < 0.98) {
      const reach = Math.sin(Math.min(1, pull * 1.15) * Math.PI);
      pose.blink = 0;
      pose.armLf = pose.armRf = 0.5 + reach * 0.9;
      pose.armL = pose.armR = -0.5;
    }
    // at the table: both hands hold the glass or cookie, even while talking
    const held = !to && spot === 'table' && (props?.activity === 'drink' || props?.activity === 'eat');
    hold = still ? (held ? 1 : 0) : THREE.MathUtils.clamp(hold + (held ? dt : -dt) * 2.2, 0, 1);
    const using = props?.state === 'idle' ? THREE.MathUtils.smoothstep(anim.pose.armRf, 0.5, 1.1) : 0;
    if (hold > 0) {
      const lifting = THREE.MathUtils.lerp(0.4, 1.15, using);
      pose.armLf = THREE.MathUtils.lerp(pose.armLf, lifting, hold);
      pose.armRf = THREE.MathUtils.lerp(pose.armRf, lifting, hold);
      pose.armL = pose.armR = THREE.MathUtils.lerp(pose.armL, -1.12, hold);
    }
    // a game card: walk up to it, lift it in both hands, then say so once
    const fetched = props?.fetching && !to && spot === 'cards' ? props.fetching : null;
    carry = still ? (fetched ? 1 : 0) : THREE.MathUtils.clamp(carry + (fetched ? dt * 1.4 : -dt * 4), 0, 1);
    if (carry > 0) {
      pose.armLf = pose.armRf = THREE.MathUtils.lerp(pose.armLf, 1.1, carry);
      pose.armL = pose.armR = THREE.MathUtils.lerp(pose.armL, -1.0, carry);
    }
    if (fetched && carry >= 1 && !delivered) { delivered = true; onPicked(); }
    nibo.apply(pose, mouth, here.yaw);
    // settle down onto the side, or get up again
    lie += ((asleep ? 1 : 0) - lie) * (still ? 1 : 1 - Math.exp(-dt * 3.5));
    nibo.root.quaternion.slerp(LYING_ROTATION, lie);
    nibo.root.position.lerp(LYING_POSITION, lie);
    sheet.shape(THREE.MathUtils.smootherstep(pull, 0, 1), THREE.MathUtils.smoothstep(lie, 0.3, 1));
    sheet.mesh.position.y = asleep ? Math.max(0, anim.pose.squash - 0.01) * 0.25 : 0; // rises with each breath
    for (const card of cards) {
      const lifted = card.id === props?.fetching ? THREE.MathUtils.smootherstep(carry, 0, 1) : 0;
      const hands = new THREE.Vector3(0, 1.05, 0.8).multiplyScalar(SCALE).applyQuaternion(nibo.root.quaternion).add(nibo.root.position);
      card.group.position.lerpVectors(card.rest, hands, lifted);
      // lying nearly flat on the floor, upright and facing you once held
      card.group.rotation.set(THREE.MathUtils.lerp(-1.15, -0.1, lifted), 0, THREE.MathUtils.lerp(-0.18, 0, lifted));
    }
    book.visible = !to && spot === 'desk' && props?.activity === 'study';
    // from the table into Nibo's hands, then up to the mouth
    const inHands = (target: THREE.Vector3) => target
      .set(0, THREE.MathUtils.lerp(0.8, 1.1, using), THREE.MathUtils.lerp(0.74, 0.72, using))
      .multiplyScalar(SCALE).applyQuaternion(nibo.root.quaternion).add(nibo.root.position);
    const drinking = props?.activity === 'drink' ? hold : 0, eating = props?.activity === 'eat' ? hold : 0;
    glass.position.lerpVectors(GLASS_REST, inHands(mouthPoint), drinking);
    glass.rotation.x = -using * 0.85 * drinking;
    cookie.position.lerpVectors(COOKIE_REST, inHands(mouthPoint), eating);
    cookie.rotation.x = (0.9 + using * 0.5) * eating;
    stage.shadow.position.set(here.p.x, SPOTS[spot].floor + 0.012, here.p.z);
    stage.shadow.visible = !to && lie < 0.3;
    placeZzz(lie > 0.9 ? nibo.root : null);
    stage.renderer.render(stage.scene, stage.camera);
  };
  handle = requestAnimationFrame(frame);

  return {
    update,
    dispose: () => {
      cancelAnimationFrame(handle);
      removeEventListener('resize', resize);
      canvas.removeEventListener('pointerup', tap);
      stage.renderer.dispose();
    },
  };
}

// The rules of the space game, with no drawing, so they can be tested.
import type { GameEvent } from './sound';

export const HALF = 2; // how far the ship may go to each side
export const SHIP = 0.5; // hit radius
export const ROCK = 0.45;
export const LASER_SECONDS = 6;
const REACH = 22; // how far ahead the laser burns
const FAR = -40;
const STEER = 11; // fastest sideways move, units a second

export type Pickup = 'star' | 'shield' | 'laser';
export interface Rock { x: number; z: number; kind: number }
export interface Item { x: number; z: number; type: Pickup }
export interface Run {
  x: number;
  time: number;
  rocks: Rock[];
  items: Item[];
  wait: number;
  starWait: number;
  powerWait: number;
  stars: number;
  shield: boolean;
  /** seconds of laser left */
  laser: number;
  /** things that blew up since the drawing last looked */
  blasts: { x: number; z: number; ship?: boolean }[];
  over: boolean;
  /** what happened since the sound and vibration last looked */
  events: GameEvent[];
}

export const newRun = (): Run => ({ x: 0, time: 0, rocks: [], items: [], wait: 1.2, starWait: 2, powerWait: 5, stars: 0, shield: false, laser: 0, blasts: [], over: false, events: [] });
export const speed = (time: number) => Math.min(26, 9 + time * 0.3);
export const spacing = (time: number) => Math.max(0.34, 0.95 - time * 0.012);
export const score = (run: Run) => Math.floor(run.time) + run.stars * 5;

const somewhere = (random: () => number) => (random() * 2 - 1) * HALF;

function comets(run: Run, random: () => number) {
  // half of them come straight at you, so sitting still is not a strategy
  const x = random() < 0.5 ? run.x : somewhere(random);
  run.rocks.push({ x, z: FAR, kind: Math.floor(random() * 3) });
  // later they come in pairs, always with a gap the ship fits through
  if (run.time > 20 && random() < Math.min(0.5, (run.time - 20) / 80)) {
    run.rocks.push({ x: x > 0 ? x - 2.5 : x + 2.5, z: FAR, kind: Math.floor(random() * 3) });
  }
}

export function step(run: Run, elapsed: number, target: number, random: () => number = Math.random): Run {
  if (run.over) return run;
  // a long frame (the app came back from the background) must not jump a rock through the ship
  const dt = Math.min(0.05, Math.max(0, elapsed));
  const want = Math.max(-HALF, Math.min(HALF, target));
  run.x += Math.max(-STEER * dt, Math.min(STEER * dt, want - run.x));
  run.time += dt;
  run.laser = Math.max(0, run.laser - dt);

  run.wait -= dt;
  if (run.wait <= 0) {
    comets(run, random);
    run.wait = spacing(run.time);
  }
  run.starWait -= dt;
  if (run.starWait <= 0) {
    const x = somewhere(random);
    for (let i = 0; i < 3; i++) run.items.push({ x, z: FAR - 5 - i * 2, type: 'star' });
    run.starWait = 3;
  }
  run.powerWait -= dt;
  if (run.powerWait <= 0) {
    run.items.push({ x: somewhere(random), z: FAR - 2, type: random() < 0.5 ? 'shield' : 'laser' });
    run.powerWait = 6 + random() * 5;
  }

  const move = speed(run.time) * dt;
  for (const item of run.items) item.z += move;
  run.items = run.items.filter((item) => {
    if (Math.hypot(item.x - run.x, item.z) >= SHIP + 0.35) return item.z < 8;
    run.events.push(item.type);
    if (item.type === 'star') run.stars += 1;
    else if (item.type === 'shield') run.shield = true;
    else run.laser = LASER_SECONDS;
    return false;
  });

  for (const rock of run.rocks) rock.z += move;
  run.rocks = run.rocks.filter((rock) => {
    if (run.laser > 0 && rock.z < 0 && rock.z > -REACH && Math.abs(rock.x - run.x) < ROCK + 0.25) {
      run.blasts.push({ x: rock.x, z: rock.z });
      run.events.push('zap');
      return false;
    }
    if (!run.over && Math.hypot(rock.x - run.x, rock.z) < SHIP + ROCK) {
      if (run.shield) {
        run.shield = false;
        run.events.push('shield-break');
        run.blasts.push({ x: rock.x, z: rock.z });
      } else {
        run.over = true;
        run.events.push('crash');
        run.blasts.push({ x: run.x, z: 0, ship: true });
      }
      return false;
    }
    return rock.z < 8;
  });
  return run;
}

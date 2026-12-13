import { HALF, LASER_SECONDS, newRun, score, speed, spacing, step, type Run } from './logic';

const play = (run = newRun(), seconds = 1, target = 0, random = () => 0.9) => {
  for (let i = 0; i < seconds * 60 && !run.over; i++) step(run, 1 / 60, target, random);
  return run;
};
const alone = (patch: Partial<Run>): Run => ({ ...newRun(), wait: 99, starWait: 99, powerWait: 99, ...patch });

test('a rock coming straight at a still ship ends the run and blows the ship up', () => {
  const run = play(alone({ rocks: [{ x: 0, z: -5, kind: 0 }] }), 2);
  expect(run.over).toBe(true);
  expect(run.blasts).toContainEqual({ x: 0, z: 0, ship: true });
  const at = run.time;
  step(run, 1, 0);
  expect(run.time).toBe(at);
});

test('a shield takes one hit', () => {
  const run = play(alone({ shield: true, rocks: [{ x: 0, z: -5, kind: 0 }] }), 2);
  expect([run.over, run.shield, run.blasts.length]).toEqual([false, false, 1]);
  expect(run.events).toEqual(['shield-break']);
});

test('a laser burns what is ahead, then runs out', () => {
  const run = play(alone({ laser: LASER_SECONDS, rocks: [{ x: 0, z: -15, kind: 0 }, { x: HALF, z: -15, kind: 0 }] }), 0.1);
  expect(run.rocks).toHaveLength(1);
  expect(play(run, LASER_SECONDS).laser).toBe(0);
});

test('stars and power-ups are picked up by flying into them', () => {
  const run = play(alone({ items: [{ x: 0, z: -3, type: 'star' }, { x: 0, z: -5, type: 'shield' }, { x: 0, z: -7, type: 'laser' }] }), 1.5);
  expect([run.stars, run.shield, run.laser > 0, run.items.length]).toEqual([1, true, true, 0]);
  expect(score(run)).toBe(Math.floor(run.time) + 5);
});

test('it gets faster and busier, within limits', () => {
  expect(speed(30)).toBeGreaterThan(speed(0));
  expect(speed(10_000)).toBe(26);
  expect(spacing(10_000)).toBe(0.34);
});

test('a pair of rocks always leaves a gap', () => {
  for (const r of [0.01, 0.2, 0.45]) {
    const run = alone({ time: 200, wait: 0 });
    step(run, 0.01, 0, () => r);
    const [a, b] = run.rocks.map((rock) => rock.x);
    expect(Math.abs(a - b)).toBeGreaterThanOrEqual(2.4);
  }
});

test('the ship stays on the field and a huge frame moves little', () => {
  const run = newRun();
  step(run, 60, 100);
  expect(run.time).toBe(0.05);
  expect(run.x).toBeLessThan(0.6);
  expect(play(alone({}), 3, 100).x).toBe(HALF);
});

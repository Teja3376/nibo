import { route, SPOTS, type SpotName } from './scene';

// footprints of the furniture on the floor: [name, centre x, centre z, half width, half depth]
const FURNITURE: [string, number, number, number, number][] = [
  ['coffee table', 0.14, 0.42, 0.4, 0.3],
  ['tv stand', -2.1, 1.55, 0.55, 0.62],
  ['bed', -1.5, -1.72, 1.02, 0.75],
  ['sofa', 1.62, 0.55, 0.5, 0.65],
];
const BODY = 0.34; // half of Nibo's body width on the floor

test('no walk between any two places crosses the furniture', () => {
  const names = Object.keys(SPOTS) as SpotName[];
  const hits: string[] = [];
  for (const from of names) {
    for (const to of names) {
      if (from === to) continue;
      let at = SPOTS[from].p;
      for (const leg of route(from, to)) {
        if (!leg.hop) {
          for (let i = 0; i <= 20; i++) {
            const p = at.clone().lerp(leg.p, i / 20);
            for (const [name, x, z, w, d] of FURNITURE) {
              if (Math.abs(p.x - x) < w + BODY && Math.abs(p.z - z) < d + BODY) hits.push(`${from}->${to} ${name}`);
            }
          }
        }
        at = leg.p;
      }
    }
  }
  expect([...new Set(hits)]).toEqual([]);
});

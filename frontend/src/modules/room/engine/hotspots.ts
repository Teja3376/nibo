// Where each tappable thing is: invisible spheres, positions from the Blender room.
import * as THREE from 'three';

import { GAMES } from '@/modules/game/constants/games';
import type { RoomThing } from '@/types/character';

import { roomInfo } from '../assets/roomInfo';
import { cardRest } from './cards';

const at = (p: readonly number[], dy = 0) => new THREE.Vector3(p[0], p[1] + dy, p[2]);
const { floor, bed, ceiling, tv, window: pane } = roomInfo.points;

const SPOTS: [RoomThing, THREE.Vector3, number][] = [
  ['floor', at(floor), 0.34], ['floor', at(floor, -1.25), 0.22], // shade and base only: the pole stands in front of the desk
  ['bed', at(bed), 0.3],
  ['ceiling', at(ceiling), 0.5],
  ['tv', at(tv), 0.62],
  ['curtains', at(pane, 0.1), 0.85],
  ['sleep', new THREE.Vector3(-1.5, 0.55, -1.7), 0.68],
  ['study', new THREE.Vector3(2.1, 0.85, -1.55), 0.45],
  ['relax', new THREE.Vector3(1.55, 0.5, 0.62), 0.62],
  ['drink', new THREE.Vector3(0.14, 0.44, 0.44), 0.42],
  ...GAMES.map(({ id }, i): [RoomThing, THREE.Vector3, number] => [`game:${id}`, cardRest(i), 0.26]),
];

/** The nearest thing under the finger, or null. */
export function thingAt(ray: THREE.Ray): RoomThing | null {
  let best: RoomThing | null = null;
  let closest = Infinity;
  for (const [thing, centre, radius] of SPOTS) {
    if (ray.distanceToPoint(centre) > radius) continue;
    const distance = ray.origin.distanceTo(centre);
    if (distance < closest) { closest = distance; best = thing; }
  }
  return best;
}

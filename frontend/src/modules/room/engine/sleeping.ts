// How Nibo sleeps: down on the mattress with its head on the pillow, under the bed's own sheet.
import * as THREE from 'three';

import { SCALE } from './scene';

const BED_Z = -1.72; // the middle of the mattress, which runs left to right
export const MATTRESS = 0.56; // top of the mattress
const HEAD = new THREE.Vector3(-2.05, 0.96, -1.46); // resting in the pillow
const UP = new THREE.Vector3(-0.9, 0.43, 0).normalize(); // feet to head: lying, head raised by the pillow
const FRONT = new THREE.Vector3(0.18, 0.4, 0.9); // the face stays toward you
const ASLEEP_SCALE = SCALE * 0.88;

const front = FRONT.clone().addScaledVector(UP, -FRONT.dot(UP)).normalize();
const right = new THREE.Vector3().crossVectors(UP, front);
export const LYING_ROTATION = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, UP, front));
export const LYING_POSITION = HEAD.clone().addScaledVector(UP, -1.52 * ASLEEP_SCALE);

const SEGMENTS = 44;
const FOLDED = -1.42; // where the top edge lies on a made bed
const CHIN = HEAD.x + 0.34; // where it ends up once pulled
const FOOT = -0.53;
const BODY_Z = HEAD.z;

/**
 * The bed's one sheet. `shape(pull, body)` draws it: `pull` slides the top edge from the made-bed
 * fold up to Nibo's chin, `body` raises it over whoever is underneath.
 */
export function createSheet() {
  const geometry = new THREE.PlaneGeometry(1, 1, SEGMENTS, SEGMENTS);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const uv = Array.from({ length: position.count }, (_, i) => [position.getX(i) + 0.5, position.getY(i) + 0.5] as const);
  const colour: number[] = [];
  const sage = new THREE.Color(0x8a9a7b), cream = new THREE.Color(0xefe4d2);
  for (const [along] of uv) {
    const c = along < 0.16 ? cream : sage; // the turned-down top band
    colour.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;

  const { smoothstep, lerp } = THREE.MathUtils;
  let drawn = '';
  function shape(pull: number, body: number) {
    const key = `${pull.toFixed(3)} ${body.toFixed(3)}`;
    if (key === drawn) return;
    drawn = key;
    const from = lerp(FOLDED, CHIN, pull);
    for (let i = 0; i < position.count; i++) {
      const [along, across] = uv[i];
      const x = from + (FOOT - from) * along;
      const z = BED_Z - 0.76 + across * 1.52;
      const reach = Math.abs(z - BODY_Z) / 0.6;
      const round = reach < 1 ? Math.cos((reach * Math.PI) / 2) ** 0.7 : 0;
      // highest over the tummy, falling away to the feet
      const mound = body * round * 0.5 * (1 - 0.75 * smoothstep(x, -1.45, -0.7)) * smoothstep(x, CHIN - 0.22, CHIN + 0.2);
      const roll = 0.03 * (1 - smoothstep(along, 0, 0.16)) + 0.012;
      const folds = 0.008 * Math.sin(z * 13 + x * 5) + 0.006 * Math.sin(x * 16 - z * 6);
      const hang = 0.2 * smoothstep(Math.abs(across - 0.5) * 2, 0.9, 1); // over the sides of the mattress
      position.setXYZ(i, x, MATTRESS + mound + roll + folds - hang, z);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  shape(0, 0);
  return { mesh, shape };
}

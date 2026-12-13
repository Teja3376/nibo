// The game cards lying on the floor, one per game.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { GAMES, type GameId } from '@/modules/game/constants/games';

/** Where card number `i` rests: the open floor at the front right, further games fanned to the left of it. */
export const cardRest = (i: number) => new THREE.Vector3(0.66 - i * 0.42, 0.15, 4.9 + i * 0.1);

function face(title: string) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b2140';
  g.fillRect(0, 0, 256, 340);
  g.fillStyle = '#f4f1ea';
  for (const [x, y] of [[30, 40], [210, 30], [180, 110], [48, 170], [225, 190], [110, 24]]) g.fillRect(x, y, 5, 5);
  g.fillStyle = '#e8a25c';
  g.beginPath(); g.arc(128, 128, 56, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d9c7a3';
  g.lineWidth = 10;
  g.beginPath(); g.ellipse(128, 132, 96, 26, -0.3, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffc46b';
  g.fillRect(0, 238, 256, 102);
  g.fillStyle = '#231703';
  g.font = '700 38px system-ui, sans-serif';
  g.textAlign = 'center';
  title.split(' ').forEach((word, i) => g.fillText(word, 128, 280 + i * 42));
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCards() {
  const edge = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });
  return GAMES.map(({ id, title }, i) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.48, 0.035, 2, 0.012), edge);
    // unlit, so the card reads clearly whatever the lamps are doing
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.44), new THREE.MeshBasicMaterial({ map: face(title) }));
    front.position.z = 0.019;
    group.add(body, front);
    group.scale.setScalar(1.15);
    return { id: id as GameId, group, rest: cardRest(i) };
  });
}

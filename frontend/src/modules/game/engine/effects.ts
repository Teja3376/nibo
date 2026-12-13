// What the player sees of the power-ups and explosions.
import * as THREE from 'three';

const SPARKS = 90;

// a soft round dot, so sparks are not drawn as squares
function dot() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!, fade = g.createRadialGradient(16, 16, 2, 16, 16, 15);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/** A burst of glowing sparks with a flash. One object per slot, reused. */
export function createBlasts(scene: THREE.Scene, slots = 6) {
  const map = dot();
  const pool = Array.from({ length: slots }, () => {
    const positions = new Float32Array(SPARKS * 3);
    const colors = new Float32Array(SPARKS * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const sparks = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.3, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sparks.frustumCulled = false;
    sparks.visible = flash.visible = false;
    scene.add(sparks, flash);
    return { sparks, flash, positions, velocity: new Float32Array(SPARKS * 3), colors, age: 0, life: 0, size: 1 };
  });
  let next = 0;
  const color = new THREE.Color();

  return {
    fire(x: number, y: number, z: number, size: number) {
      const b = pool[next++ % pool.length];
      b.age = 0;
      b.life = 0.7 * size ** 0.5;
      b.size = size;
      for (let i = 0; i < SPARKS; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar((1.5 + Math.random() * 4) * size);
        b.velocity.set([v.x, v.y, v.z], i * 3);
        b.positions.set([x, y, z], i * 3);
        color.setHSL(0.02 + Math.random() * 0.12, 1, 0.5 + Math.random() * 0.25);
        b.colors.set([color.r, color.g, color.b], i * 3);
      }
      b.sparks.geometry.attributes.color.needsUpdate = true;
      b.flash.position.set(x, y, z);
      b.sparks.visible = b.flash.visible = true;
    },
    update(dt: number) {
      for (const b of pool) {
        if (!b.sparks.visible) continue;
        b.age += dt;
        const t = b.age / b.life;
        if (t >= 1) { b.sparks.visible = b.flash.visible = false; continue; }
        for (let i = 0; i < b.positions.length; i++) b.positions[i] += b.velocity[i] * dt;
        b.sparks.geometry.attributes.position.needsUpdate = true;
        b.sparks.material.opacity = 1 - t;
        b.flash.scale.setScalar(b.size * (0.2 + Math.min(1, t * 3) * 0.7));
        b.flash.material.opacity = Math.max(0, 0.9 - t * 3);
      }
    },
    clear() {
      for (const b of pool) b.sparks.visible = b.flash.visible = false;
    },
  };
}

/** Pickups (told apart by shape as well as colour), the shield bubble and the laser beam. */
export function createPowers(scene: THREE.Scene) {
  const glow = (color: number) => new THREE.MeshBasicMaterial({ color });
  const instances = (geometry: THREE.BufferGeometry, color: number) => {
    const mesh = new THREE.InstancedMesh(geometry, glow(color), 24);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  };
  const star = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.12 : 0.28;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const pickups = {
    star: instances(new THREE.ExtrudeGeometry(star, { depth: 0.07, bevelEnabled: false }), 0xffc46b),
    shield: instances(new THREE.TorusGeometry(0.28, 0.09, 10, 24), 0x6fe3c4),
    laser: instances(new THREE.OctahedronGeometry(0.34), 0xff6f91),
  };
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), new THREE.MeshBasicMaterial({ color: 0x6fe3c4, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 22, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff6f91, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.rotation.x = Math.PI / 2;
  bubble.visible = beam.visible = false;
  scene.add(bubble, beam);
  return { pickups, bubble, beam };
}

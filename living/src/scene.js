// NiboScene: fixed camera, and the places in the room Nibo can be, with clear floor routes between them.
import * as THREE from "three";

export const SCALE = .62;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// `way` leads from the open floor to the place, around the furniture
export const SPOTS = {
  center: { p: V(0, .02, 1.72), yaw: 0, floor: .02, way: [] },
  sofa: { p: V(1.43, .33, .68), yaw: -.78, floor: .43, way: [V(.62, .02, 1.3)] },
  desk: { p: V(1.60, .35, -1.55), yaw: 1.05, floor: .45, way: [V(.72, .02, 1.15), V(.7, 0, -.2), V(1.1, 0, -1.05)] },
  bed: { p: V(-1.36, .55, -1.02), yaw: .34, floor: .66, way: [V(-.9, .02, 1.2), V(-.78, 0, .25), V(-.72, 0, -.65)] },
};

// hop by hop: back out along the old route, then in along the new one
export function route(from, to, current) {
  const points = [...(SPOTS[from]?.way || [])].reverse();
  points.push(...SPOTS[to].way, SPOTS[to].p);
  const legs = [];
  let last = current;
  for (const next of points) {
    const n = Math.max(1, Math.ceil(last.distanceTo(next) / .95));
    for (let i = 1; i <= n; i++) legs.push(last.clone().lerp(next, i / n));
    last = next;
  }
  return legs;
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0b0a);
  const camera = new THREE.PerspectiveCamera(34, 1, .5, 80);

  // soft contact shadow under Nibo
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), grd = g.createRadialGradient(32, 32, 3, 32, 32, 31);
  grd.addColorStop(0, "rgba(0,0,0,.55)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .66), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; scene.add(shadow);

  // one composition; only the distance changes, so the room's width always fits
  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(10.5, 2.45 / (half * camera.aspect));
    camera.position.set(0, 1.0 + d * .36, d * .94);
    camera.lookAt(0, 1.28, -.25);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pointAt(px, py, w, h, floorY) {
    ray.setFromCamera(ndc.set((px / w) * 2 - 1, -(py / h) * 2 + 1), camera);
    return ray.ray.at((floorY - ray.ray.origin.y) / ray.ray.direction.y, new THREE.Vector3());
  }
  const unitsPerPixel = (p, h) => (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(p)) / h;

  return { renderer, scene, camera, shadow, resize, pointAt, unitsPerPixel, ray };
}

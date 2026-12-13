// NiboScene: fixed camera, and the places in the room Nibo can be, with clear floor routes between them.
import * as THREE from "three";

export const SCALE = .62;
export type ViewName = "room" | "tv" | "bed" | "desk" | "opening";
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type SpotName = "center" | "sofa" | "desk" | "bed" | "table" | "cushion" | "cards";

// shared corners of the walking lanes: left of the coffee table, and behind it
const FRONT_LEFT = V(-.7, .02, 1.52), LEFT = V(-.72, .02, .45), BACK_LEFT = V(-.68, .02, -.5), BACK_RIGHT = V(.5, .02, -.55);

// `way` leads from the open floor to the place, around the furniture
export const SPOTS: Record<SpotName, { p: THREE.Vector3; yaw: number; floor: number; way: THREE.Vector3[] }> = {
  center: { p: V(0, .02, 2.55), yaw: 0, floor: .02, way: [] },
  table: { p: V(.14, .02, 1.28), yaw: 0, floor: .02, way: [] },
  cards: { p: V(.18, .02, 4.45), yaw: .8, floor: .02, way: [] }, // beside the game cards
  cushion: { p: V(-.3, .02, 2.45), yaw: -1.96, floor: .02, way: [] }, // beside you, in front of the TV
  sofa: { p: V(1.14, .33, .75), yaw: -.78, floor: .43, way: [V(.62, .02, 1.55)] },
  desk: { p: V(1.44, .35, -1.55), yaw: 1.05, floor: .45, way: [FRONT_LEFT, LEFT, BACK_LEFT, BACK_RIGHT, V(1.05, .02, -1.1)] },
  bed: { p: V(-1.15, .6, -1.55), yaw: .2, floor: .66, way: [FRONT_LEFT, LEFT, V(-.82, .02, -.55)] },
};

export interface Leg {
  p: THREE.Vector3;
  hop: boolean;
}

const raised = (name: SpotName) => SPOTS[name].p.y > .2;

// Walk on the floor; hop only to get down from, or up onto, a piece of furniture.
export function route(from: SpotName, to: SpotName): Leg[] {
  const out = [...SPOTS[from].way].reverse();
  const back = [...SPOTS[to].way];
  // two places that share a lane: don't walk to its start only to come straight back
  while (out.length > 1 && back.length > 1 && out[out.length - 1] === back[0] && out[out.length - 2] === back[1]) {
    out.pop();
    back.shift();
  }
  if (out.length && out[out.length - 1] === back[0]) back.shift();
  const legs: Leg[] = [...out, ...back].map((p) => ({ p, hop: false }));
  legs.push({ p: SPOTS[to].p, hop: raised(to) });
  if (raised(from)) legs[0].hop = true;
  return legs;
}

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0b0a);
  const camera = new THREE.PerspectiveCamera(34, 1, .5, 80);

  const ray = new THREE.Raycaster();

  // soft contact shadow under Nibo
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, grd = g.createRadialGradient(32, 32, 3, 32, 32, 31);
  grd.addColorStop(0, "rgba(0,0,0,.55)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .66), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; scene.add(shadow);

  // Two viewpoints. "room": a straight, eye-level view with Nibo close in front. "tv": sitting
  // beside Nibo, looking at the screen. The camera glides between them.
  type View = { position: THREE.Vector3; target: THREE.Vector3; fov: number };
  const views: Record<ViewName, View> = {
    room: { position: V(0, 2.45, 11), target: V(0, 1.4, 0), fov: 40 },
    tv: { position: V(1.2, 2.3, 4.45), target: V(-1.6, .72, 1.75), fov: 60 },
    bed: { position: V(-.45, 2.5, 4.3), target: V(-1.55, .92, -1.65), fov: 40 },
    desk: { position: V(.1, 3.0, 4.0), target: V(1.55, .95, -1.5), fov: 40 },
    opening: { position: V(0, 2.1, 9.6), target: V(0, .95, 2.5), fov: 36 }, // closer on Nibo for the first hello
  };
  const now: View = { position: views.room.position.clone(), target: views.room.target.clone(), fov: views.room.fov };
  let want: View = views.room;

  const apply = (view: View) => {
    camera.position.copy(view.position);
    camera.fov = view.fov;
    camera.lookAt(view.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  // the lens that shows `half` units of width at `distance`, whatever the shape of the screen
  const lens = (half: number, distance: number) => Math.max(27, THREE.MathUtils.radToDeg(2 * Math.atan(half / distance / camera.aspect)));

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    views.room.fov = lens(1.57, 8.45);
    views.tv.fov = lens(1.68, 4.3);
    views.bed.fov = lens(1.38, 6.2);
    views.desk.fov = lens(1.3, 5.9);
    views.opening.fov = lens(1.2, 7.2);
    // lower the room view's aim until no empty band can show above the back wall
    views.room.target.y = 1.4;
    for (let i = 0; i < 40; i++) {
      apply(views.room);
      ray.setFromCamera(new THREE.Vector2(0, 1), camera);
      const t = (-2.7 - ray.ray.origin.z) / ray.ray.direction.z;
      if (ray.ray.origin.y + ray.ray.direction.y * t <= 5.45) break;
      views.room.target.y -= .08;
    }
    now.position.copy(want.position); now.target.copy(want.target); now.fov = want.fov;
    apply(now);
  }

  const look = (name: ViewName) => { want = views[name]; };
  /** Moves the camera toward the chosen view; true while it is still moving. */
  function glide(dt: number) {
    if (now.position.distanceTo(want.position) < .005 && Math.abs(now.fov - want.fov) < .05) return false;
    const k = 1 - Math.exp(-dt * 3);
    now.position.lerp(want.position, k);
    now.target.lerp(want.target, k);
    now.fov += (want.fov - now.fov) * k;
    apply(now);
    return true;
  }

    return { renderer, scene, camera, shadow, resize, look, glide, ray };
}

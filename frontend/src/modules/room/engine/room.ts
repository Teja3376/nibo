// RoomEnvironment: the Blender room, its baked light maps, the window, the television and the lamps.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { roomInfo as info } from "../assets/roomInfo";

const VERT = /* glsl */ `
attribute vec2 uv1;
attribute vec4 color;
varying vec2 vUv, vKind;
varying vec3 vColor, vWorld, vNormalW;
uniform float uClose, uPivot;
void main() {
  vec3 p = position;
  if (uPivot > 0.0) { float side = p.x < 0.05 ? -1.0 : 1.0; float edge = 0.05 + side * uPivot; p.x = edge + (p.x - edge) * (1.0 + uClose * 1.45); p.z += uClose * 0.08; }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
  vUv = uv; vKind = uv1; vColor = color.rgb;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform sampler2D mapA, mapB;
uniform vec3 uDay, uMoon, uCeil, uFloor, uBed, uTv, uAmbient;
varying vec2 vUv, vKind;
varying vec3 vColor, vWorld, vNormalW;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  float kind = floor(vKind.x * 4.0);
  vec3 albedo = vColor;
  if (kind == 1.0) {        // wood: long streaks with a few darker rings
    float g = noise(vWorld * vec3(38.0, 38.0, 2.4)) * 0.6 + noise(vWorld * vec3(9.0, 9.0, 1.1)) * 0.4;
    albedo *= 0.80 + 0.40 * g;
  } else if (kind == 2.0) { // fabric: fine weave
    albedo *= 0.90 + 0.14 * noise(vWorld * 95.0) + 0.07 * noise(vWorld * 17.0);
  } else {
    albedo *= 0.975 + 0.05 * noise(vWorld * 6.0);
  }
  vec3 a = texture2D(mapA, vUv).rgb, b = texture2D(mapB, vUv).rgb;
  a *= a; b *= b;           // maps are stored square-root encoded
  vec3 light = uDay * a.r + uMoon * a.g + uCeil * a.b + uFloor * b.r + uBed * b.g + uTv * b.b + uAmbient;
  vec3 col = albedo * light;
  if (kind == 3.0) {        // satin surfaces catch a soft edge highlight
    vec3 v = normalize(cameraPosition - vWorld);
    col += light * 0.05 * pow(1.0 - abs(dot(v, vNormalW)), 3.0);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uTop, uBottom, uOrb, uHill; uniform float uStars; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = mix(uBottom, uTop, smoothstep(0.15, 0.95, vUv.y));
  vec2 g = vUv * 55.0; float s = step(0.965, hash(floor(g))) * smoothstep(0.22, 0.0, length(fract(g) - 0.5));
  c += s * uStars * smoothstep(0.35, 0.7, vUv.y);
  float d = distance(vUv, vec2(0.66, 0.74));
  c = mix(c, uOrb, smoothstep(0.062, 0.052, d)); c += uOrb * 0.18 * smoothstep(0.24, 0.05, d);
  float h1 = 0.30 + 0.07 * sin(vUv.x * 7.0 + 1.0), h2 = 0.22 + 0.06 * sin(vUv.x * 11.0 + 4.0);
  c = mix(c, uHill * 1.5, smoothstep(h1 + 0.006, h1 - 0.006, vUv.y));
  c = mix(c, uHill, smoothstep(h2 + 0.006, h2 - 0.006, vUv.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
const loadMap = (url: string) => new THREE.TextureLoader().loadAsync(url).then((t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; });

/* ---------- the television picture: calm slow scenes, so the room light changes gently ---------- */
function television() {
  const c = document.createElement("canvas"); c.width = 160; c.height = 90;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const fill = (color: string, x: number, y: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const dot = (color: string, x: number, y: number, r: number) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const waves = (color: string, y: number, amp: number, phase: number) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, 90); for (let x = 0; x <= 160; x += 8) g.lineTo(x, y + Math.sin(x / 19 + phase) * amp); g.lineTo(160, 90); g.fill(); };
  const scenes: ((t: number) => void)[] = [
    (t) => { fill("#7cc4ee", 0, 0, 160, 90); dot("#fff6c8", 124, 20, 11); waves("#2d7fb8", 52, 4, t); waves("#1b5f92", 66, 5, -t * 1.3); },
    (t) => { fill("#f29b5c", 0, 0, 160, 90); dot("#ffe3a0", 80, 46 + t, 20); waves("#8a4a56", 60, 7, t * .3); waves("#4a2b3d", 72, 5, -t * .2); },
    (t) => { fill("#0c1230", 0, 0, 160, 90); for (let i = 0; i < 40; i++) dot("#cfd8ff", (i * 47) % 160, (i * 29) % 55, .8); dot("#e8ecff", 36, 22, 8); waves("#141a38", 68, 8, 2); },
    (t) => { fill("#8fb4c9", 0, 0, 160, 90); waves("#2c6a86", 58, 4, t); const x = 78 + Math.sin(t / 3) * 6; g.fillStyle = "#27343a"; g.beginPath(); g.ellipse(x, 56, 15, 22, 0, 0, 7); g.fill(); dot("#27343a", x + 9, 31, 9); for (let i = 0; i < 5; i++) dot("#27343a", x - 14 + i, 38 + i * 6, 4); waves("#1f5570", 70, 5, -t); },
  ];
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
  const average = new THREE.Color(), target = new THREE.Color();
  let clock = 0, since = 1;
  return {
    texture, average,
    update(dt: number) {
      clock += dt; since += dt;
      if (since < 0.14) return; // about 7 pictures a second is plenty
      since = 0;
      const i = Math.floor(clock / 8) % scenes.length, mixIn = Math.min(1, (clock % 8) / 1.2);
      scenes[(i + scenes.length - 1) % scenes.length](clock);
      g.globalAlpha = mixIn; scenes[i](clock); g.globalAlpha = 1;
      const d = g.getImageData(0, 0, 160, 90).data;
      let r = 0, gr = 0, b = 0, n = 0;
      for (let k = 0; k < d.length; k += 4 * 61) { r += d[k]; gr += d[k + 1]; b += d[k + 2]; n++; }
      target.setRGB(r / n / 255, gr / n / 255, b / n / 255, THREE.SRGBColorSpace);
      average.lerp(target, 0.35);
      texture.needsUpdate = true;
    },
  };
}

export async function loadRoom(base64: string, maps: [string, string], scene: THREE.Object3D) {
  const [gltf, mapA, mapB] = await Promise.all([new GLTFLoader().parseAsync(bytes(base64), ""), loadMap(maps[0]), loadMap(maps[1])]);
  const black = () => ({ value: new THREE.Color(0, 0, 0) });
  const uniforms = { mapA: { value: mapA }, mapB: { value: mapB }, uDay: black(), uMoon: black(), uCeil: black(), uFloor: black(), uBed: black(), uTv: black(), uAmbient: black() };
  const close = { value: 0 };
  const room = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...uniforms, uClose: close, uPivot: { value: 0 } }, toneMapped: true });
  const cloth = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...uniforms, uClose: close, uPivot: { value: info.window[2] / 2 + 0.36 } }, side: THREE.DoubleSide, toneMapped: true });

  const tv = television(), shades = {} as Record<"floor" | "bed" | "ceiling", THREE.MeshStandardMaterial>, parts: Record<string, THREE.Mesh> = {};
  gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts[o.name] = o as THREE.Mesh; });
  parts.RoomStatic.material = room;
  parts.Curtains.material = cloth;
  parts.Curtains.frustumCulled = false;
  for (const k of ["floor", "bed", "ceiling"] as const) {
    const m = new THREE.MeshStandardMaterial({ color: 0xf2e6d2, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffbe78, emissiveIntensity: 0 });
    parts["shade_" + k].material = m;
    shades[k] = m;
  }
  // give the two screens picture coordinates, measured across their own width and height
  const screenUv = (mesh: THREE.Mesh, alongX: number, alongZ: number) => {
    const p = mesh.geometry.attributes.position, uv: number[] = [], across: number[] = [];
    for (let i = 0; i < p.count; i++) across.push(p.getX(i) * alongX + p.getZ(i) * alongZ);
    mesh.geometry.computeBoundingBox();
    const lo = Math.min(...across), hi = Math.max(...across), box = mesh.geometry.boundingBox!;
    for (let i = 0; i < p.count; i++) uv.push((across[i] - lo) / (hi - lo), (p.getY(i) - box.min.y) / (box.max.y - box.min.y));
    mesh.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  };
  const yaw = THREE.MathUtils.degToRad(50);
  screenUv(parts.screen_tv, Math.cos(yaw), -Math.sin(yaw));
  const tvOff = new THREE.Color(0x0b0d10), tvMat = new THREE.MeshBasicMaterial({ map: tv.texture, color: tvOff });
  parts.screen_tv.material = tvMat;
  const monitor = new THREE.MeshBasicMaterial({ color: 0x14202a });
  parts.screen_monitor.material = monitor;
  scene.add(gltf.scene);

  // outside the window, and a faint pane of glass
  const [wx, wy, ww, wh, back] = info.window;
  const sky = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: SKY_FRAG,
    uniforms: { uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }, uOrb: { value: new THREE.Color() }, uHill: { value: new THREE.Color() }, uStars: { value: 0 } },
  });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(ww + 0.5, wh + 0.5), sky); outside.position.set(wx, wy, back - 0.22); scene.add(outside);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.4, depthWrite: false }));
  glass.position.set(wx, wy, back - 0.03); scene.add(glass);

  return { uniforms, close, shades, tv, tvMat, tvOff, monitor, sky: sky.uniforms, info };
}

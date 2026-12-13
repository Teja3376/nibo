// Draws the space game: Nibo in its ship, asteroids, planets and stars.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { niboGlb } from '@/modules/room/assets/nibo';
import { createAnimator } from '@/modules/room/engine/anim';
import { loadCharacter } from '@/modules/room/engine/character';
import { colors } from '@/theme/tokens';

import { spaceGlb } from '../assets/space';
import { createBlasts, createPowers } from './effects';
import { HALF, newRun, ROCK, score, speed, step } from './logic';
import { createSound, type GameEvent } from './sound';

export interface Result { score: number; seconds: number; stars: number }

export interface Game {
  restart: () => void;
  setPaused: (paused: boolean) => void;
  setSound: (on: boolean) => void;
  dispose: () => void;
}

const loadSpace = (base64: string) => new GLTFLoader().parseAsync(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer, '');

export async function createGame(canvas: HTMLCanvasElement, hud: HTMLElement, onOver: (result: Result) => void, onEvent: (event: GameEvent) => void): Promise<Game> {
  const [space, nibo, anim] = await Promise.all([loadSpace(spaceGlb), loadCharacter(niboGlb), createAnimator('game')]);
  const model = (name: string) => space.scene.getObjectByName(name)!;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(colors.night);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 200);
  camera.position.set(0, 5, 8);
  camera.lookAt(0, 0, -4);
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x2a2030, 1.8));
  const sun = new THREE.DirectionalLight(0xfff0dd, 2.2);
  sun.position.set(4, 6, 5);
  scene.add(sun);

  // Nibo rides in the tub, both turned to face the way they fly
  const hull = model('Ship');
  hull.rotation.y = Math.PI;
  const ship = new THREE.Group();
  ship.scale.setScalar(0.28);
  ship.add(hull, nibo.root);
  scene.add(ship);

  const rocks = [1, 2, 3].map((n) => {
    const source = model(`Rock${n}`) as THREE.Mesh;
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, 32);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  });

  const planets = (['PlanetRinged', 'PlanetOcean', 'PlanetBanded'] as const).map((name, i) => {
    const planet = model(name);
    planet.position.set([-12, 11, -4][i], [4, 2, 9][i], [-50, -85, -120][i]);
    planet.scale.setScalar([3, 3.4, 4.5][i]);
    scene.add(planet);
    return planet;
  });

  const points = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) points.set([(Math.random() - 0.5) * 90, (Math.random() - 0.4) * 50, -Math.random() * 120 + 10], i * 3);
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: colors.ink, size: 0.16 }));
  scene.add(stars);

  const blasts = createBlasts(scene);
  const sound = createSound();
  const { pickups, bubble, beam } = createPowers(scene);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dead = 0; // seconds since the ship blew up
  let told = false;

  let run = newRun();
  let target = 0;
  let paused = false;
  let shown = '';
  const keys = new Set<string>();
  const spot = new THREE.Object3D();

  let held: number | null = null; // pointer id
  let lastX = 0;
  const down = (e: PointerEvent) => { sound.wake(); held = e.pointerId; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); };
  // the ship moves as far as the finger does, wherever the finger is
  const move = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    target = THREE.MathUtils.clamp(target + ((e.clientX - lastX) / canvas.clientWidth) * HALF * 3, -HALF, HALF);
    lastX = e.clientX;
  };
  const up = () => { held = null; };
  const keyDown = (e: KeyboardEvent) => keys.add(e.key);
  const keyUp = (e: KeyboardEvent) => keys.delete(e.key);
  const resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // wide enough for the whole field on a narrow phone
    camera.fov = Math.max(45, THREE.MathUtils.radToDeg(2 * Math.atan(3.1 / (9.4 * camera.aspect))));
    camera.updateProjectionMatrix();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  addEventListener('keydown', keyDown);
  addEventListener('keyup', keyUp);
  addEventListener('resize', resize);
  resize();

  let last = performance.now();
  let handle = 0;
  const frame = (ms: number) => {
    handle = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
    last = ms;
    if (paused || document.hidden) return;

    if (keys.has('ArrowLeft')) target = Math.max(-HALF, target - 7 * dt);
    if (keys.has('ArrowRight')) target = Math.min(HALF, target + 7 * dt);
    step(run, dt, target);
    for (const event of run.events.splice(0)) {
      sound.play(event);
      if (event !== 'star') onEvent(event);
    }
    for (const blast of run.blasts.splice(0)) {
      blasts.fire(blast.x, 0.2, blast.z, blast.ship ? 2.4 : 1);
      if (blast.ship) {
        anim.set('confused');
        hull.visible = false; // the ship is gone; Nibo tumbles free
      }
    }
    // let the explosion be seen before the card appears
    if (run.over) {
      dead += dt;
      if (dead > 1.2 && !told) {
        told = true;
        onOver({ score: score(run), seconds: Math.floor(run.time), stars: run.stars });
      }
    }
    const text = `${score(run)}${run.shield ? '  ·  SHIELD' : ''}${run.laser > 0 ? `  ·  LASER ${Math.ceil(run.laser)}` : ''}`;
    if (text !== shown) {
      shown = text;
      hud.textContent = text;
    }

    anim.update(dt, ms);
    blasts.update(dt);
    const pose = { ...anim.pose };
    if (!run.over) pose.armLf = pose.armRf = 0.9; // hands forward, steering
    nibo.apply(pose, null, Math.PI);
    ship.position.set(run.x, run.over ? Math.min(dead, 2.5) * 0.5 : Math.sin(ms / 400) * 0.06, 0);
    ship.rotation.z = run.over ? (still ? 0 : dead * 3) : THREE.MathUtils.clamp((run.x - target) * 0.5, -0.45, 0.45);
    // a short shake on impact
    const shake = run.over && !still ? Math.max(0, 0.4 - dead) : 0;
    camera.position.set((Math.random() - 0.5) * shake, 5 + (Math.random() - 0.5) * shake, 8);

    bubble.visible = run.shield && !run.over;
    bubble.position.set(run.x, 0.25, 0);
    beam.visible = run.laser > 0 && !run.over;
    beam.position.set(run.x, 0.15, -11.8);
    beam.scale.x = beam.scale.z = 0.8 + Math.sin(ms / 40) * 0.25;

    const taken = { star: 0, shield: 0, laser: 0 };
    for (const item of run.items) {
      spot.position.set(item.x, 0.2, item.z);
      spot.scale.setScalar(1);
      spot.rotation.set(0, ms / 300, 0);
      spot.updateMatrix();
      if (taken[item.type] < 24) pickups[item.type].setMatrixAt(taken[item.type]++, spot.matrix);
    }
    for (const type of ['star', 'shield', 'laser'] as const) {
      pickups[type].count = taken[type];
      pickups[type].instanceMatrix.needsUpdate = true;
    }

    const count = [0, 0, 0];
    for (const rock of run.rocks) {
      spot.position.set(rock.x, 0.1, rock.z);
      spot.scale.setScalar(ROCK * 1.1);
      spot.rotation.set(rock.z * 0.2, rock.x + rock.z * 0.15, 0);
      spot.updateMatrix();
      rocks[rock.kind].setMatrixAt(count[rock.kind]++, spot.matrix);
    }
    rocks.forEach((mesh, kind) => { mesh.count = count[kind]; mesh.instanceMatrix.needsUpdate = true; });

    if (!run.over) {
      const forward = speed(run.time) * dt;
      for (const planet of planets) {
        planet.position.z += forward * 0.08;
        planet.rotation.y += dt * 0.1;
        if (planet.position.z > -25) planet.position.z -= 105;
      }
      for (let i = 2; i < points.length; i += 3) {
        points[i] += forward * 0.5;
        if (points[i] > 10) points[i] -= 120;
      }
      starGeometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };
  handle = requestAnimationFrame(frame);

  return {
    restart: () => {
      run = newRun();
      target = 0;
      shown = '';
      dead = 0;
      told = false;
      hull.visible = true;
      blasts.clear();
      anim.set('idle');
      anim.cancel();
    },
    setPaused: (next) => { paused = next; },
    setSound: sound.setOn,
    dispose: () => {
      cancelAnimationFrame(handle);
      sound.dispose();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      removeEventListener('keydown', keyDown);
      removeEventListener('keyup', keyUp);
      removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}

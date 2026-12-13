// NiboCharacter: loads the rigged GLB and turns a pose (plus mouth shape) into bones and morph targets.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { Pose } from "./anim";
import type { Mouth } from "@/modules/voice/visemes";

const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();

function material(name: string): THREE.Material | null {
  const base = { vertexColors: true, name };
  if (name === "Nibo_Skin" || name === "Nibo_Lid") return new THREE.MeshPhysicalMaterial({ ...base, side: name === "Nibo_Lid" ? THREE.DoubleSide : THREE.FrontSide, roughness: .82, sheen: .7, sheenRoughness: .5, sheenColor: new THREE.Color(0x9fe8de) });
  if (name === "Nibo_Fur") return new THREE.MeshStandardMaterial({ ...base, roughness: .9, side: THREE.DoubleSide });
  if (name === "Nibo_Shut") return new THREE.MeshStandardMaterial({ ...base, roughness: .8, side: THREE.DoubleSide });
  if (name === "Nibo_Eye") return new THREE.MeshStandardMaterial({ ...base, roughness: .12, side: THREE.DoubleSide });
  return null;
}

export async function loadCharacter(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, "");
  const model = gltf.scene, bones: Record<string, THREE.Object3D> = {}, morphs: THREE.Mesh[] = [];
  const swapped = new Map<THREE.Material, THREE.Material>();
  model.traverse((node) => {
    if ((node as THREE.Bone).isBone) bones[node.name] = node;
    const o = node as THREE.Mesh;
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const old = o.material as THREE.MeshStandardMaterial;
    let m = swapped.get(old);
    if (!m) {
      m = material(old.name) ?? undefined;
      if (!m) {
        if (old.name === "Nibo_Glint") m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        else { old.vertexColors = false; old.side = THREE.DoubleSide; m = old; }
        if (old.name === "Nibo_Glow") old.emissiveIntensity = 1.1;
      }
      swapped.set(old, m);
    }
    o.material = m!;
    if (o.morphTargetDictionary) morphs.push(o);
  });

  // open eyes and closed eyes are separate shapes; only one set is ever drawn
  const open = ["NiboEyes", "NiboWhites", "NiboLids"].map((n) => model.getObjectByName(n));
  const shut = model.getObjectByName("NiboShut");

  const root = new THREE.Group();   // placed in the room
  const squash = new THREE.Group(); // breathing and landing
  squash.add(model);
  root.add(squash);
  model.updateMatrixWorld(true);

  // remember rest poses, so rotations can be given in model space (x right, y up, z toward the viewer)
  const rest: Record<string, { q: THREE.Quaternion; p: THREE.Vector3; parent: THREE.Quaternion }> = {};
  for (const [name, b] of Object.entries(bones)) {
    rest[name] = { q: b.quaternion.clone(), p: b.position.clone(), parent: b.parent!.getWorldQuaternion(new THREE.Quaternion()) };
  }
  function turn(name: string, x = 0, y = 0, z = 0) {
    const b = bones[name], r = rest[name];
    if (!b) return;
    q.setFromEuler(e.set(x, y, z, "YXZ"));
    b.quaternion.copy(r.parent).invert().multiply(q).multiply(r.parent).multiply(r.q);
  }
  function shift(name: string, y: number) {
    const b = bones[name], r = rest[name];
    if (b) b.position.copy(r.p).add(v.set(0, y, 0).applyQuaternion(q.copy(r.parent).invert()));
  }
  function morph(name: string, value: number) {
    for (const m of morphs) {
      const i = m.morphTargetDictionary?.[name];
      if (i !== undefined && m.morphTargetInfluences) m.morphTargetInfluences[i] = THREE.MathUtils.clamp(value, 0, 1);
    }
  }

  const clamp = THREE.MathUtils.clamp;
  function apply(p: Pose, mouth: Mouth | null, faceYaw: number) {
    squash.position.y = p.y;
    squash.scale.set(1 + p.squash * .5, 1 - p.squash, 1 + p.squash * .5);
    root.rotation.set(0, faceYaw + p.turn, 0); // all three: lying down leaves a lean behind otherwise
    turn("body", p.lean);
    turn("head", p.headPitch, p.headYaw, p.headRoll);
    turn("armL", -p.armLf, 0, p.armL);
    turn("armR", -p.armRf, 0, -p.armR);
    turn("legL", -p.legs * 1.05 - p.stepL, 0, p.legs * .12);
    turn("legR", -p.legs * 1.05 - p.stepR, 0, -p.legs * .12);
    squash.rotation.z = p.sway;
    turn("earL", 0, 0, p.earL);
    turn("earR", 0, 0, -p.earR);
    turn("earTipL", 0, 0, p.tipL);
    turn("earTipR", 0, 0, -p.tipR);
    bones.tail1?.scale.setScalar(1 - .82 * p.tuck); // asleep, the tail is curled away under the cover
    turn("tail1", 0, p.tail, 0);
    turn("tail2", p.tailTip * .5, p.tail * .7, 0);
    turn("tail3", p.tailTip, p.tail * .5, 0);
    turn("crest", 0, 0, p.crest);
    for (const [k, s] of [["browL", 1], ["browR", -1]] as const) {
      turn(k, 0, 0, s * p.browTilt * (s > 0 ? .22 : .08));
      shift(k, p.brow * .045 + (s > 0 ? p.browTilt * .04 : 0));
    }
    const closed = p.blink > .86;
    for (const part of open) if (part) part.visible = !closed;
    if (shut) shut.visible = closed;
    morph("blink", p.blink);
    morph("lookL", p.lookX); morph("lookR", -p.lookX);
    morph("lookUp", p.lookY); morph("lookDown", -p.lookY);
    // speech wins over the expression's mouth
    const talk = mouth ? 1 : 0, m: Mouth = mouth || {};
    morph("closed", talk ? m.closed || 0 : clamp(p.smileShut, 0, 1));
    morph("open", talk ? m.open || 0 : p.open);
    morph("oo", talk ? m.oo || 0 : p.oo);
    morph("wide", talk ? m.wide || 0 : p.wide);
    morph("sad", talk ? 0 : p.sad);
  }

  return { root, apply };
}

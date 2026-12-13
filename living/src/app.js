// Ties Nibo's world together: life routine, conversation, floating input, panels.
import * as THREE from "three";
import { createStage, route, SCALE, SPOTS } from "./scene.js";
import { loadRoom } from "./room.js";
import { createLighting, LIGHTS } from "./lighting.js";
import { loadCharacter } from "./character.js";
import { createAnimator } from "./anim.js";
import { createBrain } from "./brain.js";
import * as voice from "./voice.js";

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICON = {
  chat: "M5 5h14v11H11l-5 4v-4H5z", cal: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1-4 4-5 7-5s6 1 7 5",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4", stop: "M7 7h10v10H7z",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 11c.6.5 1 1.2 1 2h5c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z",
  keys: "M3 7h18v10H3zM7 11h0M11 11h0M15 11h0M8 14h8", send: "M12 19V5M6 11l6-6 6 6", x: "M6 6l12 12M18 6L6 18",
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

/* ---------------------------------------------------------------- preferences */
const defaults = { name: "Charan", greet: true, spoken: true, rate: 1, lang: "en-IN", theme: "dark", wander: true, motion: true, ai: true, notify: false, captions: true, history: [], schedule: [], lights: { ...LIGHTS } };
let S = { ...defaults };
try { S = { ...defaults, ...JSON.parse(localStorage.getItem("nibo-home") || "{}") }; } catch { /* storage blocked */ }
const save = () => { try { localStorage.setItem("nibo-home", JSON.stringify(S)); } catch { /* storage blocked */ } };
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const calm = () => reduced.matches || !S.motion;

/* ---------------------------------------------------------------- world */
const canvas = $("#world"), app = $("#app");
let stage, nibo, anim, lights, activity = "idle";
const brain = createBrain();
const here = { p: SPOTS.center.p.clone(), yaw: 0, scale: SCALE };
let from = null, to = null, spot = "center", queue = [];
let mode = "greeting"; // greeting | free | listening | thinking | talking | typing
let speech = null, mic = null, mouth = null, idleFor = 0, routine = 0, turnId = 0;

const themeName = () => (S.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : S.theme);
function applyTheme() {
  document.documentElement.dataset.theme = themeName();
}
function setRoom(changes) {
  lights.set(changes);
  Object.assign(S.lights, changes); save();
}
// what Nibo does with itself: a place and a looping animation
const DO = { idle: ["center", "idle"], relax: ["sofa", "sit"], watch: ["sofa", "watch"], work: ["desk", "typing"], sleep: ["bed", "sleep"] };
function doActivity(name) {
  activity = name; idleFor = 0; anim.cancel();
  moveTo(DO[name][0]); anim.set(DO[name][1]);
}
function resize() {
  stage.resize(app.clientWidth, app.clientHeight);
  if (spot === "perch") moveTo("perch", true);
}

/* ---------- where Nibo is ---------- */
function target(name) {
  if (name !== "perch") return { p: SPOTS[name].p.clone(), yaw: SPOTS[name].yaw, scale: SCALE };
  const dock = $("#dock").getBoundingClientRect(), box = app.getBoundingClientRect();
  const typed = Math.min(1, ($("#text").value.length || 0) / 28);
  const px = dock.left - box.left + dock.width * (.3 + typed * .4), py = dock.top - box.top - 9;
  // the spot on the floor that lines up with the top edge of the input, so Nibo seems to stand on it
  const p = stage.pointAt(px, py, box.width, box.height, .03);
  const scale = (128 * stage.unitsPerPixel(p, box.height)) / 2.65;
  return { p, yaw: 0, scale };
}
function snap(next) {
  Object.assign(here, { yaw: next.yaw, scale: next.scale });
  here.p.copy(next.p);
}
// one hop of the journey; Theatre's hop clip supplies the timing of take-off and landing
function nextHop() {
  const leg = queue.shift();
  if (!leg) { to = from = null; return; }
  from = { p: here.p.clone(), yaw: here.yaw, scale: here.scale };
  const last = !queue.length;
  const heading = Math.atan2(leg.p.x - from.p.x, leg.p.z - from.p.z);
  to = { p: leg.p, scale: leg.scale, yaw: last ? leg.yaw : THREE.MathUtils.clamp(heading, -1.5, 1.5) };
  anim.hop();
}
function moveTo(name, instant) {
  const end = target(name), was = spot;
  if (was === name && !instant) return;
  spot = name; queue = [];
  if (instant || calm()) { to = from = null; return snap(end); }
  const direct = name === "perch" || was === "perch";
  const points = direct ? [end.p] : route(was, name, here.p);
  queue = points.map((p, i) => ({ p, scale: end.scale, yaw: i === points.length - 1 ? end.yaw : 0 }));
  nextHop();
}
// come to the middle and pay attention
function attend(state) {
  idleFor = 0;
  anim.cancel();
  activity = "idle";
  if (spot !== "center" && spot !== "perch") moveTo("center");
  anim.set(state);
}
const ROUTINE = [["relax", 22], ["idle", 14], ["work", 20], ["idle", 16]];
function live(dt) {
  if (mode !== "free" || !S.wander || calm() || !$("#panel").hidden || !$("#lamps").hidden) return;
  if (activity === "watch" || activity === "sleep") return; // stays put until you say otherwise
  idleFor += dt;
  const wait = routine === 0 ? 18 : ROUTINE[(routine - 1) % ROUTINE.length][1];
  if (idleFor < wait) return;
  const next = ROUTINE[routine % ROUTINE.length][0];
  routine++;
  doActivity(next);
}

/* ---------- frame loop: 60 fps when something happens, 30 when calm, none when hidden ---------- */
let last = performance.now(), frames = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = ms; return; }
  const busy = mode !== "free" || to || lights.busy;
  if (!busy && ms - last < 31) return;
  const dt = Math.min(.05, (ms - last) / 1000);
  last = ms; frames++;
  anim.update(dt, ms);
  lights.update(dt, ms);
  live(dt);
  if (to) {
    const t = anim.pose.travel;
    here.p.lerpVectors(from.p, to.p, t);
    here.yaw = THREE.MathUtils.lerp(from.yaw, to.yaw, t);
    here.scale = THREE.MathUtils.lerp(from.scale, to.scale, t);
    if (anim.hopDone) { snap(to); nextHop(); }
  } else if (spot === "perch") {
    here.p.lerp(target("perch").p, 1 - Math.exp(-dt * 6));
  }
  nibo.root.position.copy(here.p);
  nibo.root.scale.setScalar(here.scale);
  // ease the mouth between shapes so speech doesn't flicker
  if (speech) {
    const want = speech.mouth(), k = 1 - Math.exp(-dt * 28);
    mouth = mouth || {};
    for (const key of ["closed", "open", "oo", "wide"]) mouth[key] = (mouth[key] || 0) + ((want[key] || 0) - (mouth[key] || 0)) * k;
  } else mouth = null;
  const pose = calm() ? { ...anim.pose, y: 0, squash: 0, tail: 0, tailTip: 0, crest: 0 } : anim.pose;
  nibo.apply(pose, mouth, here.yaw);
  stage.shadow.position.set(here.p.x, (SPOTS[spot]?.floor ?? here.p.y) + .012, here.p.z);
  stage.shadow.scale.setScalar(here.scale / SCALE);
  stage.shadow.visible = spot !== "perch" && !to;
  stage.renderer.render(stage.scene, stage.camera);
}

/* ---------------------------------------------------------------- conversation */
function status(text, live) {
  $("#status").textContent = text;
  $("#dot").className = live || "";
}
function caption(who, text) {
  const you = $("#you"), says = $("#says");
  if (who === "me") { you.textContent = text; says.textContent = ""; }
  else says.textContent = text;
  $("#bubble").hidden = !S.captions || !(you.textContent || says.textContent);
}
let hideTimer;
function fadeBubble(ms) {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { $("#bubble").hidden = true; $("#you").textContent = ""; $("#says").textContent = ""; }, ms);
}
function interrupt() {
  turnId++;
  mic?.cancel(); mic = null;
  voice.stopSpeaking(); speech = null;
  setMic(false);
}
function rest() {
  mode = $("#dock").classList.contains("open") ? "typing" : "free";
  idleFor = 0; routine = 0;
  status("Tap the mic or type");
  anim.set(mode === "typing" ? "listening" : "idle");
}
const AFTER = { happy: "happy", excited: "excited", confused: "confused" };

function talk(text, mood = "happy", gesture, then) {
  clearTimeout(hideTimer);
  mode = "talking";
  attend(mood === "sad" ? "sad" : "talking");
  if (gesture || AFTER[mood]) anim.set(gesture || AFTER[mood]);
  caption("nibo", text);
  status(S.spoken && voice.support().voice ? "Nibo is talking. Tap to stop" : "Nibo is talking (silent)", "talk");
  speech = voice.speak(text, { audible: S.spoken, rate: S.rate, onEnd: (interrupted) => {
    speech = null;
    if (interrupted) return;
    rest();
    if (then) doActivity(then);
    else if (mood === "sleepy" || mood === "sad") anim.set(mood);
    if (brain.pending) status("Nibo is waiting for your answer");
    else fadeBubble(5000);
  } });
}

async function hear(text) {
  interrupt();
  const mine = turnId;
  clearTimeout(hideTimer);
  S.history.push({ who: "me", text }); S.history = S.history.slice(-60); save();
  caption("me", text);
  mode = "thinking"; attend("thinking"); status("Nibo is thinking", "think");
  let reply = brain.respond(text);
  const started = performance.now();
  if (reply.ai && S.ai) {
    const answer = await voice.think(S.history, S.name);
    if (answer) reply = { text: answer, mood: "happy" };
  }
  await new Promise((r) => setTimeout(r, Math.max(0, 650 - (performance.now() - started))));
  if (mine !== turnId) return; // interrupted while thinking
  if (reply.room) setRoom(reply.room);
  if (reply.save) { S.schedule.push({ id: Date.now(), ...reply.save }); card(reply.save); count(); }
  S.history.push({ who: "nibo", text: reply.text }); save();
  talk(reply.text, reply.mood, null, reply.activity);
}

function card(item) {
  const el = $("#card");
  el.innerHTML = `<strong>${esc(item.when)}</strong><span>${esc(item.what)}</span><em>Prototype note, won't ring</em>`;
  el.hidden = false;
  clearTimeout(card.t);
  card.t = setTimeout(() => { el.hidden = true; }, 6000);
}
const count = () => { $("#count").textContent = S.schedule.length || ""; $("#count").hidden = !S.schedule.length; };

/* ---------------------------------------------------------------- voice input */
function setMic(on) {
  $("#mic").innerHTML = icon(on ? "stop" : "mic");
  $("#mic").setAttribute("aria-label", on ? "Stop listening" : "Talk to Nibo");
  $("#mic").classList.toggle("on", on);
}
function toggleMic() {
  if (mic) return mic.stop();
  interrupt(); closeInput();
  clearTimeout(hideTimer);
  $("#you").textContent = ""; $("#says").textContent = ""; $("#bubble").hidden = true;
  mode = "listening"; attend("listening"); status("Listening. Tap to stop", "listen"); setMic(true);
  mic = voice.listen({
    lang: S.lang,
    onText: (t) => caption("me", t),
    onDone: (t) => { mic = null; setMic(false); if (t) hear(t); else { rest(); status("I didn't catch that"); } },
    onError: (why) => {
      mic = null; setMic(false); rest();
      const message = why === "unavailable" ? "Voice input isn't available in this view, so type to me instead."
        : why === "denied" ? "The microphone is blocked. Allow it in your browser, or type to me."
        : why === "silence" ? "I didn't hear anything. Tap the mic and try again."
        : "The microphone didn't work just now. Typing still does.";
      $("#you").textContent = ""; caption("nibo", message); $("#bubble").hidden = false; fadeBubble(5000);
    },
  });
}

/* ---------------------------------------------------------------- floating input */
let perching;
function openInput() {
  if (mic) interrupt();
  $("#lamps").hidden = true;
  $("#dock").classList.add("open");
  $("#text").focus({ preventScroll: true });
  if (mode === "free" || mode === "greeting") { if (mode === "greeting") interrupt(); mode = "typing"; anim.cancel(); anim.set("listening"); }
  $("#bubble").hidden = true; // Nibo stands where the caption was
  clearTimeout(perching);
  perching = setTimeout(() => moveTo("perch"), calm() ? 0 : 340); // after the bar has finished growing
  status("Nibo is watching you type");
}
function closeInput() {
  if (!$("#dock").classList.contains("open")) return;
  clearTimeout(perching);
  $("#dock").classList.remove("open");
  $("#text").blur();
  moveTo("center");
  if (mode === "typing") rest();
}

/* ---------------------------------------------------------------- panels */
const sw = (key, title, note = "") => `<label class="row"><span><b>${title}</b>${note ? `<small>${note}</small>` : ""}</span><input type="checkbox" role="switch" data-key="${key}" ${S[key] ? "checked" : ""}></label>`;
const pick = (key, title, options) => `<label class="row"><span><b>${title}</b></span><select data-key="${key}">${options.map(([v, n]) => `<option value="${v}" ${String(S[key]) === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
const group = (title, body) => `<section><h3>${title}</h3><div class="group">${body}</div></section>`;
const info = (title, note) => `<div class="row"><span><b>${title}</b><small>${note}</small></span></div>`;
const PANELS = {
  you() {
    const has = voice.support();
    return ["You and Nibo", group("Profile", `<label class="row"><span><b>Nibo calls you</b></span><input type="text" data-key="name" maxlength="24" value="${esc(S.name)}"></label>`)
      + group("Voice", sw("spoken", "Speak replies aloud", has.voice ? `Using the ${has.voice}` : "No voice in this view") + pick("rate", "Speaking speed", [["0.85", "Slower"], ["1", "Normal"], ["1.2", "Faster"]]) + sw("captions", "Captions"))
      + group("Language", pick("lang", "I speak", [["en-IN", "English"], ["te-IN", "తెలుగు"], ["hi-IN", "हिन्दी"], ["ta-IN", "தமிழ்"]]) + info("Replies", "AI answers follow the language you use. Alarm and reminder phrases are English only here."))
      + group("Permissions", info("Microphone", has.mic ? `Asked the first time you tap the mic (${has.mic}).` : "Not available in this view.") + info("Phone, messages, apps", "Not connected in this prototype."))
      + group("Privacy and security", info("What's heard", "The mic is on only while it shows Listening. Speech is turned into text by your browser or Claude.") + info("What's stored", "Conversation and schedule stay in this browser.") + `<button class="row danger" data-act="wipe"><b>Delete conversation and schedule</b></button>`)
      + group("Notifications", sw("notify", "Reminder notifications", "Saved for the Android app. Nothing notifies yet."))
      + group("Appearance", pick("theme", "Menus", [["dark", "Dark"], ["light", "Light"], ["auto", "Match device"]]))
      + group("Nibo", sw("greet", "Greet me when I arrive") + sw("wander", "Let Nibo do its own things", "Couch, computer and back") + sw("motion", "Full animation", reduced.matches ? "Your device asks for less motion" : ""))
      + group("AI model", sw("ai", "AI answers", has.ai ? "Claude answers open questions in this prototype. The Android app is planned on Gemini." : "No AI in this view, so Nibo uses a few built-in answers."))
      + group("About", info("Nibo", "Prototype 0.2. Three.js scene, Theatre.js animation.") + info("Not built yet", "Wake word, background listening and phone control."))];
  },
  talks() {
    return ["Our conversation", (S.history.length ? `<div class="log">${S.history.map((m) => `<p class="${m.who}">${esc(m.text)}</p>`).join("")}</div>` : `<p class="empty">Nothing yet. Say hello and it will be here.</p>`)
      + `<button class="plain" data-act="fresh">Start a new conversation</button>`];
  },
  plans() {
    return ["Schedule", (S.schedule.length ? `<div class="group">${S.schedule.map((x) => `<div class="row"><span><b>${esc(x.when)}</b><small>${x.kind === "alarm" ? "Alarm" : "Reminder"}: ${esc(x.what)}</small></span><button class="plain" data-act="drop" data-id="${x.id}">Remove</button></div>`).join("")}</div>` : `<p class="empty">Nothing planned. Try “remind me to call my friend at 7”.</p>`)
      + `<p class="note">These are notes inside the prototype. No alarm will ring.</p>`];
  },
};
let panelName = null;
function openPanel(name) {
  closeInput();
  $("#lamps").hidden = true;
  panelName = name;
  const [title, body] = PANELS[name]();
  const el = $("#panel");
  el.innerHTML = `<header><h2>${title}</h2><button class="round" data-act="close" aria-label="Close">${icon("x")}</button></header><div class="body">${body}</div>`;
  el.hidden = false;
  el.querySelector("[data-act=close]").focus();
}
function openLamps() {
  closeInput();
  const L = lights.state, el = $("#lamps");
  const sw2 = (k, n) => `<button role="switch" aria-checked="${!!L[k]}" data-light="${k}">${n}</button>`;
  el.innerHTML = `<header><b>My room</b><button class="round" data-act="lamps-close" aria-label="Close">${icon("x")}</button></header>
    <div class="seg" role="group" aria-label="Time of day">${["auto", "morning", "day", "evening", "night"].map((t) => `<button aria-pressed="${L.time === t}" data-time="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>
    <div class="switches">${sw2("ceiling", "Ceiling")}${sw2("floor", "Floor lamp")}${sw2("bed", "Bedside")}${sw2("tv", "TV")}${sw2("curtains", "Curtains shut")}</div>
    <div class="seg" role="group" aria-label="What Nibo is doing">${[["idle", "Stand"], ["relax", "Sofa"], ["watch", "Watch"], ["work", "Desk"], ["sleep", "Nap"]].map(([a, n]) => `<button aria-pressed="${activity === a}" data-do="${a}">${n}</button>`).join("")}</div>
    <small>A virtual room. No real lights are connected.</small>`;
  el.hidden = false;
}
function closePanel() { $("#panel").hidden = true; panelName = null; idleFor = 0; }

/* ---------------------------------------------------------------- events */
function wire() {
  $("#top").innerHTML = `<button class="round" data-open="talks" aria-label="Conversation">${icon("chat")}</button>
    <button class="round" data-open="plans" aria-label="Schedule">${icon("cal")}<i id="count" hidden></i></button><span></span>
    <button class="round" id="bulb" aria-label="Room lights">${icon("bulb")}</button>
    <button class="round" data-open="you" aria-label="Profile and settings">${icon("user")}</button>`;
  $("#type").innerHTML = icon("keys"); $("#shut").innerHTML = icon("x"); $("#go").innerHTML = icon("send");
  setMic(false); count();
  $("#bulb").onclick = () => ($("#lamps").hidden ? openLamps() : ($("#lamps").hidden = true));
  $("#lamps").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.act === "lamps-close") { $("#lamps").hidden = true; return; }
    if (b.dataset.light) setRoom({ [b.dataset.light]: !lights.state[b.dataset.light] });
    if (b.dataset.time) setRoom({ time: b.dataset.time });
    if (b.dataset.do) { interrupt(); mode = "free"; doActivity(b.dataset.do); }
    openLamps();
  });
  $("#type").onclick = openInput; $("#hint").onclick = () => { if (speech || mic) { interrupt(); rest(); fadeBubble(1500); } else openInput(); };
  $("#shut").onclick = closeInput;
  $("#mic").onclick = toggleMic;
  $("#form").onsubmit = (e) => { e.preventDefault(); const t = $("#text").value.trim(); if (!t) return; $("#text").value = ""; closeInput(); hear(t); };
  $("#text").oninput = () => { idleFor = 0; anim.set("listening"); };
  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]"), act = e.target.closest("[data-act]");
    if (open) return openPanel(open.dataset.open);
    if (!act) return;
    if (act.dataset.act === "close") closePanel();
    if (act.dataset.act === "fresh") { interrupt(); brain.reset(); S.history = []; save(); closePanel(); rest(); }
    if (act.dataset.act === "wipe") {
      if (act.dataset.sure) { S.history = []; S.schedule = []; brain.reset(); save(); count(); openPanel("you"); }
      else { act.dataset.sure = "1"; act.innerHTML = "<b>Tap again to delete for good</b>"; }
    }
    if (act.dataset.act === "drop") { S.schedule = S.schedule.filter((x) => x.id !== +act.dataset.id); save(); count(); openPanel("plans"); }
  });
  $("#panel").addEventListener("change", (e) => {
    const key = e.target.dataset.key;
    if (!key) return;
    S[key] = e.target.type === "checkbox" ? e.target.checked : key === "rate" ? Number(e.target.value) : e.target.value.trim();
    save(); applyTheme();
    if (key === "wander" && !S.wander) doActivity("idle");
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePanel(); closeInput(); } });
  // touch Nibo
  let pokes = 0;
  canvas.addEventListener("pointerup", (e) => {
    const r = canvas.getBoundingClientRect();
    stage.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    const center = here.p.clone().add(new THREE.Vector3(0, 1.4 * here.scale, 0));
    if (stage.ray.ray.distanceToPoint(center) > 1.1 * here.scale) return closeInput();
    if (mode === "greeting") { interrupt(); rest(); fadeBubble(1500); return; } // tap skips the greeting
    if (speech) { interrupt(); rest(); fadeBubble(1500); return; }
    if (mode !== "free") return;
    attend("idle");
    anim.set(["happy", "surprised", "happy", "excited"][pokes++ % 4]);
  });
  addEventListener("resize", () => resize());
  new ResizeObserver(() => resize()).observe(app);
  // keep the input above the on-screen keyboard
  window.visualViewport?.addEventListener("resize", () => { const gap = innerHeight - visualViewport.height - visualViewport.offsetTop; app.style.setProperty("--keyboard", Math.max(0, gap) + "px"); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { interrupt(); if (mode !== "free") rest(); } });
}

async function boot() {
  applyTheme();
  try {
    stage = createStage(canvas);
    let room;
    [room, nibo, anim] = await Promise.all([loadRoom(window.ROOM_GLB, stage.scene), loadCharacter(window.NIBO_GLB), createAnimator()]);
    lights = await createLighting(stage.scene, room, S.lights);
  } catch (error) {
    console.error(error);
    $("#loading span").textContent = "Nibo couldn't wake up. This view may not support 3D graphics. Try reloading, or another browser.";
    return;
  }
  stage.scene.add(nibo.root);
  applyTheme(); wire(); resize();
  moveTo("center", true);
  snap(target("center"));
  $("#loading").hidden = true;
  requestAnimationFrame(frame);
  window.__nibo = { ready: true, hear, get x() { return here.p.toArray().map((n) => +n.toFixed(2)); }, get mode() { return mode; }, get spot() { return spot; }, get state() { return anim.state; }, get mouth() { return mouth; },
    get frames() { return frames; }, stats: () => ({ calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles }), do: (a) => { mode = "free"; doActivity(a); }, light: (c) => setRoom(c), get activity() { return activity; }, get hopping() { return !!to; }, idle: (s) => { idleFor = s; } };

  if (!S.greet) return rest();
  // notice the visitor, then wave and say hello
  mode = "greeting"; anim.set("greet"); status("Tap Nibo to skip");
  setTimeout(() => {
    if (mode !== "greeting") return;
    const h = new Date().getHours();
    const line = `Hey, hi ${S.name || "there"}! ${h < 5 || h >= 22 ? "You're up late." : "Good to see you."} What are we doing today?`;
    caption("nibo", line);
    speech = voice.speak(line, { audible: S.spoken, rate: S.rate, onEnd: (interrupted) => { speech = null; if (!interrupted) { rest(); fadeBubble(6000); } } });
    status("Tap Nibo to skip", "talk");
  }, 700);
}
boot();

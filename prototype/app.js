(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------------------------------------------------------------- icons */
const P = {
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  chat: "M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  bolt: "M13 3L5 13h6l-1 8 8-11h-6z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4",
  micoff: "M4 4l16 16M9 9v2a3 3 0 0 0 4.5 2.6M15 11V6a3 3 0 0 0-5.7-1.3M6 11a6 6 0 0 0 9 5.2M12 17v4",
  send: "M4 12l16-8-6 17-3-7z",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  x: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  music: "M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z",
  phone: "M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z",
  hand: "M8 12V5a1.5 1.5 0 0 1 3 0v5M11 9a1.5 1.5 0 0 1 3 0v2M14 10a1.5 1.5 0 0 1 3 0v1.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-3 0-4-2-7-7a1.5 1.5 0 0 1 2.5-1.5L8 14",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  clip: "M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  check: "M5 13l4 4 10-11",
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---------------------------------------------------------------- state */
const LANGS = [["en", "English", "Good", ["morning", "afternoon", "evening", "night"]],
  ["te", "తెలుగు", "", ["శుభోదయం", "శుభ మధ్యాహ్నం", "శుభ సాయంత్రం", "శుభ రాత్రి"]],
  ["hi", "हिन्दी", "", ["सुप्रभात", "नमस्ते", "शुभ संध्या", "शुभ रात्रि"]],
  ["ta", "தமிழ்", "", ["காலை வணக்கம்", "மதிய வணக்கம்", "மாலை வணக்கம்", "இனிய இரவு"]],
  ["es", "Español", "", ["Buenos días", "Buenas tardes", "Buenas tardes", "Buenas noches"]],
  ["ja", "日本語", "", ["おはよう", "こんにちは", "こんばんは", "おやすみ"]]];
const MOODS = { idle: ["front", "Here with you", ""], listening: ["left", "Listening", ""], thinking: ["up", "Thinking", "…"],
  talking: ["front", "Talking", ""], happy: ["right", "Happy", "♪"], excited: ["front", "Excited", "✦"],
  confused: ["left", "Confused", "?"], sleepy: ["front", "Sleepy", "z z"] };

const fresh = () => ({
  name: "", lang: "en", done: false, theme: "dark", vibe: "Playful", length: "Short", voice: "Pip", speed: 1, model: "Gemini Live",
  enrolled: 0,
  t: { wake: true, voicecheck: true, confirm: true, history: true, memory: true, parallax: true, motion: true, large: false, solid: false,
       haptics: true, captions: true, n_reminder: true, n_checkin: false, background: true, saver: true, screen: false, lockText: false, proactive: false },
  perm: { mic: false, notify: false, access: false, contacts: false, battery: false },
  alarms: [{ id: 1, at: "07:00", label: "Wake up", on: true }, { id: 2, at: "18:30", label: "Evening walk", on: false }],
  reminders: [{ id: 3, what: "Drink water", when: "Today, 4:00 pm", done: false }, { id: 4, what: "Call Amma", when: "Today, 8:00 pm", done: false }],
  log: [
    { id: 11, type: "chat", title: "Tell me about Godzilla", sub: "Yesterday, 9:12 pm", detail: "You asked about Godzilla. Nibo explained where the films began." },
    { id: 12, type: "voice", title: "Voice session, 2 min", sub: "Yesterday, 7:40 pm", detail: "Talked about your evening plans." },
    { id: 13, type: "action", title: "Alarm set for 07:00", sub: "Monday, 10:05 pm", detail: "Set by voice and confirmed." },
    { id: 14, type: "action", title: "Opened Music", sub: "Monday, 6:15 pm", detail: "Opened from a voice request." }],
  chat: [{ who: "them", text: "Hi, I'm Nibo. Ask me anything, or tell me what to do." }],
});
let S = fresh();
try { const saved = JSON.parse(localStorage.getItem("nibo-proto") || "null"); if (saved) S = Object.assign(S, saved, { t: Object.assign(S.t, saved.t), perm: Object.assign(S.perm, saved.perm) }); } catch (e) { /* storage blocked */ }
const save = () => { try { localStorage.setItem("nibo-proto", JSON.stringify(S)); } catch (e) { /* storage blocked */ } };
let nextId = Date.now();
const ui = { mood: null, filter: "All", q: "", chatQ: "", searching: false, track: 0, playing: false, attach: "", step: -1 };

function applyLook() {
  const r = document.documentElement;
  if (S.theme === "system") r.removeAttribute("data-theme"); else r.dataset.theme = S.theme;
  r.dataset.motion = S.t.motion ? "on" : "off";
  r.dataset.text = S.t.large ? "large" : "normal";
  r.dataset.glass = S.t.solid ? "off" : "on";
}

/* ---------------------------------------------------------------- timers (cleared on every screen change) */
let timers = [];
const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------------------------------------------------------------- components */
const hour = () => new Date().getHours();
const partOfDay = () => { const h = hour(); return h < 5 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 22 ? 2 : 3; };
function greeting() {
  const l = LANGS.find((x) => x[0] === S.lang), p = partOfDay();
  const g = S.lang === "en" ? `Good ${l[3][p]}` : l[3][p];
  return S.name ? `${g}, ${esc(S.name)}` : g;
}
const restMood = () => (partOfDay() === 3 ? "sleepy" : "idle");

function nibo(mood, id = "nibo") {
  const [img, label, fx] = MOODS[mood];
  return `<div class="nibo mood-${mood}" id="${id}"><div class="halo"></div><div class="floor"></div>
    <button data-act="poke" aria-label="Nibo, ${label}. Tap to say hello"><img src="img/${img}.webp" alt="" draggable="false"></button>
    ${fx ? `<span class="fx" aria-hidden="true">${fx}</span>` : ""}</div>`;
}
function setMood(mood, id = "nibo") {
  const el = document.getElementById(id);
  if (el) el.outerHTML = nibo(mood, id);
  const s = $("#moodLabel");
  if (s) s.textContent = MOODS[mood][1];
}
const sw = (key, label, group = "t") => `<button class="switch" role="switch" aria-checked="${!!S[group][key]}" aria-label="${esc(label)}" data-act="toggle" data-group="${group}" data-key="${key}"></button>`;
const toggleRow = (key, title, sub) => `<div class="row"><div class="grow"><b>${title}</b><span class="sub">${sub}</span></div>${sw(key, title)}</div>`;
const linkRow = (icon, title, sub, to) => `<button class="row" data-act="go" data-to="${to}"><span class="dot-ic">${ic(icon)}</span><span class="grow"><b>${title}</b><span class="sub">${sub}</span></span>${ic("next")}</button>`;
const seg = (key, options, current) => `<div class="seg" role="group" aria-label="${key}">${options.map((o) => `<button aria-pressed="${o === current}" data-act="set" data-key="${key}" data-val="${o}">${o}</button>`).join("")}</div>`;
const header = (title, extra = "") => `<header class="top"><button class="icon-btn" data-act="back" aria-label="Back">${ic("back")}</button><h2>${title}</h2>${extra}</header>`;
const page = (title, body, extra) => `${header(title, extra)}<div class="scroll">${body}</div>`;
const sim = '<span class="sim">Simulated</span>';
const empty = (title, text) => `<div class="empty"><img src="img/up.webp" alt=""><h3>${title}</h3><p>${text}</p></div>`;
const micStatus = () => S.t.wake ? `<span class="bead"></span>Waiting for “Hey Nibo”` : `<span class="bead off"></span>Wake word off`;

/* ---------------------------------------------------------------- onboarding */
const OB = ["welcome", "meet", "character", "language", "about-you", "voice-setup", "permissions", "privacy-intro", "all-set"];
function ob(route, body, cta = "Continue", extra = "") {
  const i = OB.indexOf(route);
  return `<header class="top">${i ? `<button class="icon-btn" data-act="back" aria-label="Back">${ic("back")}</button>` : ""}
    <div class="progress" role="img" aria-label="Step ${i + 1} of ${OB.length}">${OB.map((_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div>
    ${route === "all-set" ? "" : `<button class="btn soft small" data-act="skip">Skip</button>`}</header>
    <div class="ob"><div class="body">${body}</div>${extra}<button class="btn primary block" data-act="obnext">${cta}</button></div>`;
}
const PERMS = [["mic", "mic", "Microphone", "So Nibo can hear you after you wake it"], ["notify", "bell", "Notifications", "Reminders and the listening notice"],
  ["contacts", "phone", "Contacts and phone", "To call or message the right person"], ["access", "hand", "Accessibility", "To tap and type in other apps when you ask"],
  ["battery", "bolt", "Unrestricted battery", "So Android is less likely to stop Nibo"]];
const permRows = () => `<div class="list">${PERMS.map(([k, i, t, s]) => `<div class="row"><span class="dot-ic">${ic(i)}</span><div class="grow"><b>${t}</b><span class="sub">${s}</span></div>${sw(k, t, "perm")}</div>`).join("")}</div>`;
const langList = () => `<div class="list" role="radiogroup" aria-label="Language">${LANGS.map(([c, n]) => `<button class="row" role="radio" aria-checked="${S.lang === c}" data-act="set" data-key="lang" data-val="${c}"><span class="grow"><b lang="${c}">${n}</b></span>${S.lang === c ? ic("check") : ""}</button>`).join("")}</div>`;
const PRIVACY = `<div class="list">
  <div class="row"><span class="dot-ic">${ic("mic")}</span><div class="grow"><b>Wake word stays on the phone</b><span class="sub">Nothing is sent until you say “Hey Nibo” or tap the mic.</span></div></div>
  <div class="row"><span class="dot-ic">${ic("spark")}</span><div class="grow"><b>Conversations go to the AI service</b><span class="sub">Replies come from Gemini, so what you say in a session leaves the phone.</span></div></div>
  <div class="row"><span class="dot-ic">${ic("shield")}</span><div class="grow"><b>No payments, ever</b><span class="sub">Nibo won't act in banking or payment apps.</span></div></div>
  <div class="row"><span class="dot-ic">${ic("check")}</span><div class="grow"><b>You say yes first</b><span class="sub">Before calling, sending or deleting.</span></div></div></div>`;

const V = {};
V.welcome = () => ob("welcome", `${nibo("happy")}<h1 class="center">Hello. Someone's been waiting for you.</h1><p class="center muted">A small friend that listens, explains things and helps with your phone.</p>`, "Get started");
V.meet = () => ob("meet", `${nibo("excited")}<h1 class="center">I'm Nibo!</h1><p class="center muted">Say “Hey Nibo” or tap me. I'll answer in your language.</p>`, "Nice to meet you");
V.character = () => ob("character", `${nibo("idle")}<h1>What I'm like</h1><div class="list">
  <div class="row"><div class="grow"><b>Curious</b><span class="sub">I love a question like “why is the sea salty?”</span></div></div>
  <div class="row"><div class="grow"><b>Cheerful</b><span class="sub">I keep things light, and quiet down when you want.</span></div></div>
  <div class="row"><div class="grow"><b>Honest</b><span class="sub">When I don't know something, I say so.</span></div></div></div>`);
V.language = () => ob("language", `<h1>Which language feels like home?</h1><p class="muted">You can switch whenever you like, even mid-chat.</p>${langList()}`);
V["about-you"] = () => ob("about-you", `<h1>About you</h1><label for="name">What should I call you?</label><input class="field" id="name" data-bind="name" maxlength="24" autocomplete="off" placeholder="Your name or nickname" value="${esc(S.name)}">
  <p class="section">How should I sound?</p>${seg("vibe", ["Playful", "Calm", "Direct"], S.vibe)}<p class="section">How long should answers be?</p>${seg("length", ["Short", "Detailed"], S.length)}`);
V["voice-setup"] = () => ob("voice-setup", `${nibo(S.enrolled >= 3 ? "happy" : "listening")}<h1 class="center">Teach me your voice</h1>
  <p class="center muted">${S.enrolled >= 3 ? "Got it. I'll listen for you." : `Say “Hey Nibo” three times. ${S.enrolled} of 3 done.`}</p>
  <div class="wave" id="wave" aria-hidden="true">${"<i></i>".repeat(18)}</div>
  <button class="btn soft block" data-act="enrol" ${S.enrolled >= 3 ? "disabled" : ""}>${ic("mic")}${S.enrolled >= 3 ? "Voice saved" : "Record sample"}</button>
  <p class="note">${sim} No audio is recorded here. A voice match is a convenience, not a password.</p>`);
V.permissions = () => ob("permissions", `<h1>What I need, and why</h1><p class="muted">Turn on only what you want. You can change these later.</p>${permRows()}<p class="note">${sim} Android's real permission screens appear in the app.</p>`);
V["privacy-intro"] = () => ob("privacy-intro", `<h1>Your privacy, plainly</h1>${PRIVACY}`, "That's clear");
V["all-set"] = () => ob("all-set", `${nibo("excited")}<h1 class="center">All set${S.name ? ", " + esc(S.name) : ""}!</h1><p class="center muted">Tap me to say hello, or use the mic to talk.</p>
  <div class="card small"><b>Language:</b> ${LANGS.find((l) => l[0] === S.lang)[1]}<br><b>Style:</b> ${S.vibe}, ${S.length.toLowerCase()} answers<br><b>Voice match:</b> ${S.enrolled >= 3 ? "ready" : "not set up yet"}</div>`, "Enter Nibo");

/* ---------------------------------------------------------------- home */
const INTRO = { Playful: "My curl is tingling. What's the plan?", Calm: "I'm here whenever you're ready.", Direct: "Tell me what you need." };
V.home = () => {
  const mood = ui.mood || restMood();
  const next = S.reminders.find((r) => !r.done);
  const orb = (act, icon, label, extra = "") => `<button class="orb" data-act="${act}" ${extra}><i class="glass">${ic(icon)}</i>${label}</button>`;
  return `<header class="home-top"><div class="greet"><h1>${greeting()}</h1>
      <button class="status" data-act="go" data-to="privacy">${micStatus()} · demo</button></div>
    <button class="avatar-btn" data-act="go" data-to="character-lab" aria-label="Customise Nibo"><span class="avatar"></span></button></header>
  <div class="home">
    <div class="world">
      <button class="speech glass" data-act="go" data-to="${next ? "reminders" : "chat"}">${next ? `Don't forget: <b>${esc(next.what)}</b>` : INTRO[S.vibe]}</button>
      <div class="planet" aria-hidden="true"></div>
      ${nibo(mood)}
    </div>
    <button class="mood-tag" data-act="moods"><span class="bead ${mood === "sleepy" ? "off" : ""}"></span><span id="moodLabel">${MOODS[mood][1]}</span></button>
    <div class="orbs">
      ${orb("ask", "spark", "Ask", 'data-text="Tell me about Godzilla"')}
      ${orb("sheet-alarm", "clock", "Alarm")}
      ${orb("sheet-reminder", "bell", "Remind")}
      ${orb("go", "music", "Music", 'data-to="media"')}
      ${orb("go", "phone", "Call", 'data-to="phone"')}
    </div>
    <form class="talkbar glass" data-form="home"><input id="homeText" aria-label="Message Nibo" placeholder="Say or type anything" autocomplete="off" enterkeyhint="send">
      <button class="send" aria-label="Send">${ic("send")}</button><button type="button" class="mic big" data-act="go" data-to="voice" aria-label="Talk to Nibo">${ic("mic")}</button></form></div>`;
};

/* ---------------------------------------------------------------- brain effects */
function addLog(type, title, detail) {
  if (type === "chat" && !S.t.history) return;
  S.log.unshift({ id: ++nextId, type, title, sub: "Just now", detail });
  S.log = S.log.slice(0, 40);
  save();
}
function addAlarm(at, label = "Alarm") { S.alarms.push({ id: ++nextId, at, label, on: true }); addLog("action", `Alarm set for ${at}`, label); save(); }
function addReminder(what, when = "Today") { S.reminders.push({ id: ++nextId, what, when, done: false }); addLog("action", `Reminder: ${what}`, when); save(); }
function perform(p) {
  if (p.kind === "alarm") addAlarm(p.at);
  if (p.kind === "reminder") addReminder(p.what);
  if (p.kind === "music") { ui.playing = true; addLog("action", "Played music", "Sunny Paws (sample track)"); }
  if (p.kind === "open") addLog("action", `Opened ${p.app}`, "Simulated app launch");
  if (p.kind === "blocked") addLog("action", "Blocked a payment request", "Nibo does not do payments.");
  if (p.kind === "call") confirmCall(p.who);
  if (p.kind === "message") confirmMessage(p.who, p.body);
  if (p.kind === "delete") confirmClear();
}
function card(m) {
  const c = m.card;
  if (!c) return "";
  if (c.kind === "godzilla") return `<div class="card rich"><h3>Godzilla in three points</h3><div class="small">1. First film: Japan, 1954<br>2. Woken by nuclear testing<br>3. Sometimes a threat, sometimes a protector</div>
    <details><summary class="small">Why he matters</summary><p class="small muted">The first film came less than ten years after Hiroshima and Nagasaki. The monster stood for that fear.</p></details></div>`;
  if (c.kind === "alarm") return `<button class="card row" data-act="go" data-to="alarms"><span class="dot-ic">${ic("clock")}</span><span class="grow"><b>${esc(c.at)}</b><span class="sub">Alarm on</span></span>${ic("next")}</button>`;
  if (c.kind === "reminder") return `<button class="card row" data-act="go" data-to="reminders"><span class="dot-ic">${ic("bell")}</span><span class="grow"><b>${esc(c.what)}</b><span class="sub">Reminder saved</span></span>${ic("next")}</button>`;
  if (c.kind === "music") return `<button class="card row" data-act="go" data-to="media"><span class="dot-ic">${ic("music")}</span><span class="grow"><b>Sunny Paws</b><span class="sub">Playing (no sound in prototype)</span></span>${ic("next")}</button>`;
  if (c.kind === "blocked") return `<div class="card rich blocked"><b>Payment blocked</b><span class="small muted">There is no button to approve this. Use your bank or payment app yourself.</span></div>`;
  return "";
}

/* ---------------------------------------------------------------- chat */
function messages() {
  const q = ui.chatQ.toLowerCase();
  const list = S.chat.map((m, i) => ({ m, i })).filter(({ m }) => !q || m.text.toLowerCase().includes(q));
  if (!list.length) return empty(q ? "No matches" : "A fresh page", q ? "Try another word." : "Say hello and I'll answer.");
  return list.map(({ m, i }) => m.thinking ? `<div class="msg them" aria-label="Nibo is thinking"><div class="bubble"><span class="dots"><i></i><i></i><i></i></span></div></div>`
    : `<div class="msg ${m.who}"><div class="bubble">${esc(m.text)}</div>${card(m)}
      <div class="tools"><button data-act="copy" data-i="${i}">Copy</button>${m.who === "them" && m.q ? `<button data-act="retry" data-i="${i}">Retry</button>` : ""}</div></div>`).join("");
}
V.chat = () => `<header class="top"><span class="avatar"></span><h2>Nibo</h2>
    <button class="icon-btn" data-act="chat-search" aria-label="Search this chat" aria-pressed="${ui.searching}">${ic("search")}</button>
    <button class="icon-btn" data-act="go" data-to="history" aria-label="Conversation history">${ic("clock")}</button>
    <button class="icon-btn" data-act="chat-new" aria-label="New chat">${ic("plus")}</button></header>
  ${ui.searching ? `<div class="dock"><input class="field" id="chatQ" data-bind="chatQ" aria-label="Search messages" placeholder="Search messages" value="${esc(ui.chatQ)}"></div>` : ""}
  <div class="scroll" id="msgs">${messages()}</div>
  <div class="dock">
    ${ui.attach ? `<div class="pill">${ic("clip")}${esc(ui.attach)}<button data-act="unattach" aria-label="Remove attachment">${ic("x")}</button></div>` : ""}
    <div class="chips"><button class="chip" data-act="ask" data-text="Set an alarm for 6:30 am">Alarm 6:30</button><button class="chip" data-act="ask" data-text="Tell me a joke">Joke</button><button class="chip" data-act="ask" data-text="Message Amma that I am on the way">Message Amma</button><button class="chip" data-act="ask" data-text="Pay Ravi 500">Pay Ravi</button></div>
    <form class="composer glass" data-form="chat"><label class="icon-btn" aria-label="Attach a file">${ic("clip")}<input type="file" id="file" hidden accept="image/*,.pdf,.txt"></label>
      <input id="chatText" aria-label="Message Nibo" placeholder="Message Nibo" autocomplete="off" enterkeyhint="send">
      <button type="button" class="icon-btn" data-act="go" data-to="voice" aria-label="Talk instead">${ic("mic")}</button><button class="mic" aria-label="Send">${ic("send")}</button></form></div>`;

function refreshMessages(toEnd = true) {
  const el = $("#msgs");
  if (!el) return;
  el.innerHTML = messages();
  el.classList.toggle("still", !toEnd);
  if (toEnd) el.scrollTop = el.scrollHeight;
}
function reply(q) {
  const wait = { who: "them", text: "", thinking: true };
  S.chat.push(wait);
  refreshMessages();
  // not tracked in `timers`: the answer must arrive even if the user leaves the screen
  setTimeout(() => {
    const i = S.chat.indexOf(wait);
    if (i < 0) return;
    const p = NiboBrain.plan(q);
    S.chat[i] = { who: "them", text: p.text, card: ["godzilla", "alarm", "reminder", "music", "blocked"].includes(p.kind) ? p : null, q };
    perform(p);
    save();
    refreshMessages();
  }, 900);
}
function send(text) {
  const t = text.trim();
  if (!t && !ui.attach) return;
  const shown = ui.attach ? `${t || "Look at this"} (attached: ${ui.attach})` : t;
  S.chat = S.chat.filter((m) => !m.thinking);
  S.chat.push({ who: "me", text: shown });
  addLog("chat", shown, "From the chat screen");
  ui.attach = ""; ui.chatQ = ""; ui.searching = false;
  if (route() === "chat") { render(false); $("#chatText").focus(); reply(t || "attachment"); }
  else { go("chat"); setTimeout(() => reply(t), 60); }
}

V.history = () => {
  const items = S.log.filter((x) => x.type === "chat" || x.type === "voice");
  return page("Conversations", items.length ? `<div class="list">${items.map((x) => `<button class="row" data-act="detail" data-id="${x.id}"><span class="dot-ic">${ic(x.type === "voice" ? "mic" : "chat")}</span><span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc(x.sub)}</span></span>${ic("next")}</button>`).join("")}</div>` : empty("No conversations yet", "They'll appear here after you talk to me."));
};

/* ---------------------------------------------------------------- voice */
const SCRIPT = ["Tell me about Godzilla", "Set an alarm for 6:30 am", "Remind me to drink water", "Play some music"];
let V$ = null; // live voice session
V.voice = () => `<header class="top"><button class="icon-btn" data-act="back" aria-label="Back">${ic("back")}</button><span class="pill"><span class="bead live"></span><span id="vState">Listening</span></span><span class="spacer"></span><span class="pill" id="vTime" style="font-variant-numeric:tabular-nums">00:00</span></header>
  <div class="voice"><div class="center">${sim} <span class="small muted">No microphone is used</span></div>
    ${nibo("listening")}
    <div class="captions" aria-live="polite"><p class="you" id="vYou">I'm listening…</p><p class="says" id="vSays"></p></div>
    <div class="wave on" id="wave" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="animation-delay:-${((i * 7) % 11) / 12}s"></i>`).join("")}</div>
    <div class="chips" aria-label="Choose what to say">${SCRIPT.map((s) => `<button class="chip" data-act="say" data-text="${s}">“${s}”</button>`).join("")}</div>
    <div class="voice-bar">
      <button data-act="mute" aria-pressed="false" id="muteBtn"><i>${ic("micoff")}</i>Mute</button>
      <button class="end" data-act="end"><i>${ic("x")}</i>End</button>
      <button data-act="go" data-to="chat"><i>${ic("chat")}</i>Type</button></div></div>`;

function vSet(state, mood) {
  const s = $("#vState");
  if (!s) return;
  s.textContent = state;
  setMood(mood);
  $("#wave").className = "wave" + (state === "Listening" || state === "Speaking" ? " on" : state === "Thinking" ? " soft" : "");
}
function startVoice() {
  V$ = { sec: 0, muted: false, turn: 0, said: [] };
  const tick = () => { if (!$("#vTime")) return; V$.sec++; $("#vTime").textContent = clock(V$.sec); later(tick, 1000); };
  later(tick, 1000);
  later(() => say(SCRIPT[0]), 1400);
}
const clock = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function say(text) {
  if (!V$ || V$.muted) return;
  stopTimers();
  const keepTime = () => { if (!$("#vTime")) return; V$.sec++; $("#vTime").textContent = clock(V$.sec); later(keepTime, 1000); };
  later(keepTime, 1000);
  const words = text.split(" ");
  $("#vSays").textContent = "";
  vSet("Listening", "listening");
  words.forEach((_, i) => later(() => { $("#vYou").textContent = words.slice(0, i + 1).join(" "); }, 220 * (i + 1)));
  const heard = 220 * words.length + 500;
  later(() => vSet("Thinking", "thinking"), heard);
  later(() => {
    const p = NiboBrain.plan(text);
    V$.said.push(text);
    vSet("Speaking", "talking");
    const out = p.text.split(" ");
    out.forEach((_, i) => later(() => { const el = $("#vSays"); el.textContent = out.slice(0, i + 1).join(" "); el.parentElement.scrollTop = 1e4; }, 130 * i));
    later(() => { perform(p); vSet("Listening", "listening"); $("#vYou").textContent = "I'm listening. Pick something to say below."; }, 130 * out.length + 900);
  }, heard + 1100);
}
function endVoice() {
  if (V$ && V$.said.length) addLog("voice", `Voice session, ${clock(V$.sec)}`, "You said: " + V$.said.join(" · "));
  V$ = null;
}

/* ---------------------------------------------------------------- actions */
V.actions = () => {
  const alarm = S.alarms.find((a) => a.on), pending = S.reminders.filter((r) => !r.done);
  const tile = (to, icon, title, sub, wide) => `<button class="card tile ${wide ? "wide" : ""}" data-act="go" data-to="${to}"><span class="dot-ic">${ic(icon)}</span><span><b>${title}</b><br><span class="small muted">${sub}</span></span></button>`;
  const recent = S.log.filter((x) => x.type === "action").slice(0, 3);
  return `<header class="top"><h2>Actions</h2>${sim}</header><div class="scroll"><div class="tiles">
    ${tile("alarms", "clock", "Alarms", alarm ? "Next at " + alarm.at : "All off")}
    ${tile("reminders", "bell", "Reminders", pending.length + " pending")}
    ${tile("apps", "grid", "Apps", "Open by voice")}
    ${tile("media", "music", "Music", ui.playing ? "Playing" : "Paused")}
    ${tile("phone", "phone", "Calls and messages", "Always asks before calling or sending", true)}
    ${tile("screen-control", "hand", "Control other apps", S.t.screen ? "On, asks before sending" : "Off", true)}</div>
    <p class="section">Scheduled</p>
    ${pending.length || alarm ? `<div class="list">${alarm ? `<button class="row" data-act="go" data-to="alarms"><span class="dot-ic">${ic("clock")}</span><span class="grow"><b>${alarm.at}</b><span class="sub">${esc(alarm.label)}</span></span></button>` : ""}${pending.slice(0, 3).map((r) => `<button class="row" data-act="go" data-to="reminders"><span class="dot-ic">${ic("bell")}</span><span class="grow"><b>${esc(r.what)}</b><span class="sub">${esc(r.when)}</span></span></button>`).join("")}</div>` : empty("Nothing scheduled", "Ask me to remind you of something.")}
    <p class="section">Recent</p>
    ${recent.length ? `<div class="list">${recent.map((x) => `<button class="row" data-act="detail" data-id="${x.id}"><span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc(x.sub)}</span></span>${ic("next")}</button>`).join("")}</div>` : empty("No actions yet", "Completed actions show up here.")}</div>`;
};
V.alarms = () => page("Alarms", (S.alarms.length ? `<div class="list">${S.alarms.map((a) => `<div class="row"><div class="grow"><b style="font:700 1.7em var(--display)">${esc(a.at)}</b><span class="sub">${esc(a.label)}</span></div>
    <button class="icon-btn" data-act="del" data-kind="alarms" data-id="${a.id}" aria-label="Delete alarm ${esc(a.at)}">${ic("trash")}</button><button class="switch" role="switch" aria-checked="${a.on}" aria-label="Alarm ${esc(a.at)}" data-act="alarm-toggle" data-id="${a.id}"></button></div>`).join("")}</div>` : empty("No alarms", "Add one, or just ask me."))
  + `<button class="btn primary" data-act="sheet-alarm">${ic("plus")}New alarm</button><p class="note">${sim} This alarm won't ring.</p>`);
V.reminders = () => page("Reminders", (S.reminders.length ? `<div class="list">${S.reminders.map((r) => `<div class="row ${r.done ? "done" : ""}"><button class="icon-btn" data-act="done" data-id="${r.id}" aria-pressed="${r.done}" aria-label="Mark ${esc(r.what)} done">${ic("check")}</button><div class="grow"><b>${esc(r.what)}</b><span class="sub">${r.done ? "Done" : esc(r.when)}</span></div>
    <button class="icon-btn" data-act="del" data-kind="reminders" data-id="${r.id}" aria-label="Delete ${esc(r.what)}">${ic("trash")}</button></div>`).join("")}</div>` : empty("All clear", "Nothing to remember right now."))
  + `<button class="btn primary" data-act="sheet-reminder">${ic("plus")}New reminder</button>`);
const APPS = ["Music", "Camera", "Maps", "WhatsApp", "YouTube", "Photos", "Calendar", "Notes", "Clock", "Browser", "Mail", "Weather"];
V.apps = () => page("Apps", `<p class="muted">Tap one, or say “open Camera”. Banking and payment apps are never listed.</p><input class="field" id="appQ" data-bind="appQ" aria-label="Search apps" placeholder="Search apps"><div class="apps" id="appGrid">${appGrid("")}</div><p class="note">${sim} No app actually opens.</p>`);
const appGrid = (q) => { const hit = APPS.filter((a) => a.toLowerCase().includes(q.toLowerCase())); return hit.length ? hit.map((a) => `<button data-act="open-app" data-app="${a}"><i>${a[0]}</i>${a}</button>`).join("") : `<p class="muted" style="grid-column:1/-1">No app by that name.</p>`; };
const TRACKS = [["Sunny Paws", "Morning mix"], ["Curl and Glow", "Focus"], ["Tail Wag Boogie", "Dance"]];
V.media = () => { const [t, a] = TRACKS[ui.track]; return page("Music and media", `<div style="height:250px;display:flex">${nibo(ui.playing ? "happy" : "idle")}</div>
    <div class="center"><h2>${t}</h2><p class="muted">${a} · sample track</p></div>
    <div class="wave ${ui.playing ? "on" : ""}" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="animation-delay:-${((i * 5) % 9) / 10}s"></i>`).join("")}</div>
    <div class="voice-bar"><button data-act="track" data-step="-1"><i>${ic("back")}</i>Previous</button><button data-act="playpause"><i>${ic(ui.playing ? "pause" : "play")}</i>${ui.playing ? "Pause" : "Play"}</button><button data-act="track" data-step="1"><i>${ic("next")}</i>Next</button></div>
    <p class="note">${sim} No sound plays.</p>`); };
const PEOPLE = [["Amma", "Mobile"], ["Ravi", "Mobile"], ["Priya", "Work"]];
V.phone = () => page("Calls and messages", `<div class="list">${PEOPLE.map(([n, k]) => `<div class="row"><span class="dot-ic">${n[0]}</span><div class="grow"><b>${n}</b><span class="sub">${k} · sample contact</span></div>
    <button class="icon-btn" data-act="msg" data-who="${n}" aria-label="Message ${n}">${ic("chat")}</button><button class="icon-btn" data-act="call" data-who="${n}" aria-label="Call ${n}">${ic("phone")}</button></div>`).join("")}</div>
    <p class="note">${sim} Nothing is dialled or sent. The real app also asks first.</p>`);
const STEPS = ["Open WhatsApp", "Find the chat with Amma", "Type “I'm on my way”", "Ask you before pressing Send", "Press Send"];
const stepsList = () => `<div class="list">${STEPS.map((s, i) => `<div class="row"><span class="dot-ic">${i < ui.step ? ic("check") : i + 1}</span><div class="grow"><b>${s}</b><span class="sub">${i < ui.step ? "Done" : i === ui.step ? "Working…" : "Waiting"}</span></div></div>`).join("")}</div>`;
V["screen-control"] = () => page("Control other apps", `<div class="list">${toggleRow("screen", "Let Nibo tap and type", "Uses Android Accessibility, in the APK version")}</div>
    <p class="section">Try a task ${sim}</p>${stepsList()}
    ${ui.step >= 0 && ui.step < STEPS.length ? `<button class="btn danger" data-act="stop-task">Stop</button>` : `<button class="btn primary" data-act="run-task" ${S.t.screen ? "" : "disabled"}>${ui.step >= STEPS.length ? "Run again" : "Run: tell Amma I'm on my way"}</button>`}
    ${S.t.screen ? "" : `<p class="small muted center">Turn the switch on to try it.</p>`}
    <p class="section">Never touched</p><div class="card small muted">Banking, UPI and payment apps · Password and OTP screens · Anything that buys something</div>`);
function runTask(i) {
  ui.step = i;
  if (route() !== "screen-control") return;
  render(false);
  if (i === 3) return confirm("Send this message?", "WhatsApp to Amma: “I'm on my way”", "Send", () => runTask(4), () => { ui.step = -1; render(false); toast("Not sent"); });
  if (i >= STEPS.length) { addLog("action", "Messaged Amma in WhatsApp", "Simulated screen control, confirmed by you"); return toast("Done (simulated)"); }
  later(() => runTask(i + 1), 1000);
}

/* ---------------------------------------------------------------- activity */
const FILTERS = ["All", "Chats", "Voice", "Actions", "Pending"];
function activityList() {
  const type = { Chats: "chat", Voice: "voice", Actions: "action" }[ui.filter];
  let items = ui.filter === "Pending" ? S.reminders.filter((r) => !r.done).map((r) => ({ id: r.id, type: "pending", title: r.what, sub: r.when }))
    : S.log.filter((x) => !type || x.type === type);
  if (ui.q) items = items.filter((x) => (x.title + " " + x.sub).toLowerCase().includes(ui.q.toLowerCase()));
  if (!items.length) return empty(ui.q ? "No matches" : "Nothing here yet", ui.q ? `Nothing found for “${esc(ui.q)}”.` : "Talk to me and it will show up.");
  const icon = { chat: "chat", voice: "mic", action: "bolt", pending: "bell" };
  return `<div class="list">${items.map((x) => `<button class="row" data-act="${x.type === "pending" ? "go" : "detail"}" data-to="reminders" data-id="${x.id}"><span class="dot-ic">${ic(icon[x.type])}</span><span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc(x.sub)}</span></span>${ic("next")}</button>`).join("")}</div>`;
}
V.activity = () => `<header class="top"><h2>Activity</h2><button class="icon-btn" data-act="clear-all" aria-label="Clear history">${ic("trash")}</button></header>
  <div class="scroll"><input class="field" id="actQ" data-bind="q" aria-label="Search activity" placeholder="Search activity" value="${esc(ui.q)}">
  <div class="seg">${FILTERS.map((f) => `<button aria-pressed="${f === ui.filter}" data-act="filter" data-val="${f}">${f}</button>`).join("")}</div><div id="actList">${activityList()}</div></div>`;

/* ---------------------------------------------------------------- character */
const VOICES = [["Pip", "Light and bright"], ["Moss", "Warm and slow"], ["Comet", "Quick and playful"]];
V["character-lab"] = () => page("Your Nibo", `<div style="height:270px;display:flex">${nibo(ui.mood || "idle")}</div><p class="center small muted">Showing: <b id="moodLabel">${MOODS[ui.mood || "idle"][1]}</b></p>
  <p class="section">Expressions</p><div class="wrap">${Object.keys(MOODS).map((m) => `<button class="chip" aria-pressed="${(ui.mood || "idle") === m}" data-act="mood" data-val="${m}">${MOODS[m][1]}</button>`).join("")}</div>
  <p class="small muted">Moods use movement and camera angle. New facial expressions come with the 3D model.</p>
  <p class="section">Appearance</p><div class="apps">${[["front", "Front"], ["left", "Left"], ["right", "Right"], ["back", "Back"]].map(([f, n]) => `<button data-act="look" data-img="${f}"><img src="img/${f}.webp" alt="" width="72" height="72">${n}</button>`).join("")}</div>
  <p class="section">Movement</p><div class="list">${toggleRow("motion", "Animations", "Float, hop and breathe")}${toggleRow("parallax", "Follow my finger", "Nibo shifts slightly as you move")}</div>
  <p class="section">Voice</p><div class="list">${VOICES.map(([n, d]) => `<button class="row" role="radio" aria-checked="${S.voice === n}" data-act="set" data-key="voice" data-val="${n}"><span class="grow"><b>${n}</b><span class="sub">${d}</span></span>${S.voice === n ? ic("check") : ""}</button>`).join("")}</div>
  <p class="section">Personality</p>${seg("vibe", ["Playful", "Calm", "Direct"], S.vibe)}${seg("length", ["Short", "Detailed"], S.length)}
  <p class="section">Interaction</p><div class="list">${toggleRow("captions", "Show captions", "Words appear while we talk")}${toggleRow("proactive", "Say hello first", "Nibo may start a chat")}${linkRow("chat", "Language", LANGS.find((l) => l[0] === S.lang)[1], "set-language")}</div>`);

/* ---------------------------------------------------------------- settings */
V.prefs = () => `<header class="top"><h2>Settings</h2></header><div class="scroll">
  <button class="card row" data-act="go" data-to="character-lab"><span class="avatar big"></span><span class="grow"><b>${S.name ? esc(S.name) + "'s Nibo" : "Your Nibo"}</b><span class="sub">${S.vibe} · voice ${S.voice}</span></span>${ic("next")}</button>
  <div class="list">${linkRow("sliders", "General", "Name and behaviour", "set-general")}${linkRow("mic", "Voice", "Wake word and voice match", "set-voice")}${linkRow("chat", "Language", LANGS.find((l) => l[0] === S.lang)[1], "set-language")}${linkRow("spark", "AI model", S.model, "set-model")}</div>
  <div class="list">${linkRow("shield", "Privacy and security", "What's heard and stored", "privacy")}${linkRow("check", "Permissions", Object.values(S.perm).filter(Boolean).length + " of 5 on", "set-permissions")}${linkRow("bell", "Notifications", "Reminders and check-ins", "set-notify")}</div>
  <div class="list">${linkRow("clock", "Background activity", S.t.background ? "On" : "Off", "set-background")}${linkRow("bolt", "Battery", "Saver and limits", "set-battery")}${linkRow("hand", "Accessibility", "Text, motion and contrast", "set-access")}${linkRow("grid", "Appearance", S.theme + " theme", "set-look")}${linkRow("spark", "About Nibo", "Version and design system", "set-about")}</div></div>`;
V["set-general"] = () => page("General", `<label for="name">What Nibo calls you</label><input class="field" id="name" data-bind="name" maxlength="24" value="${esc(S.name)}" placeholder="Your name or nickname">
  <div class="list">${toggleRow("haptics", "Vibration on tap", "A small buzz, where supported")}${toggleRow("proactive", "Say hello first", "Nibo may start a chat")}</div><button class="btn soft" data-act="replay">Replay onboarding</button><button class="btn soft" data-act="reset">Reset prototype</button>`);
V["set-voice"] = () => page("Voice", `<div class="list">${toggleRow("wake", "“Hey Nibo” wake word", "Listens on the phone only")}${toggleRow("voicecheck", "Only my voice", "A convenience, not a password")}${toggleRow("captions", "Captions", "Show words while talking")}</div>
  <label for="speed">Speaking speed: <b id="speedVal">${Number(S.speed).toFixed(1)}×</b></label><input type="range" id="speed" data-bind="speed" min="0.7" max="1.4" step="0.1" value="${S.speed}">
  <div class="list"><button class="row" data-act="revoice"><span class="grow"><b>Voice match</b><span class="sub">${S.enrolled >= 3 ? "Set up" : "Not set up"}. Tap to record again.</span></span>${ic("next")}</button>${S.enrolled ? `<button class="row" data-act="forget-voice"><span class="grow"><b>Delete my voiceprint</b></span>${ic("trash")}</button>` : ""}</div><p class="note">${sim}</p>`);
V["set-language"] = () => page("Language", `${langList()}<p class="small muted">The greeting changes now. Chat replies in this prototype stay in English.</p>`);
V["set-model"] = () => page("AI model", `<div class="list">${[["Gemini Live", "Live voice in many languages. Needs internet."], ["Gemini text", "Typed chat only. Uses less data."]].map(([n, d]) => `<button class="row" role="radio" aria-checked="${S.model === n}" data-act="set" data-key="model" data-val="${n}"><span class="grow"><b>${n}</b><span class="sub">${d}</span></span>${S.model === n ? ic("check") : ""}</button>`).join("")}</div>
  <div class="list">${toggleRow("memory", "Remember things about me", "Names and likes, to answer better")}</div><p class="note">${sim} No model is connected.</p>`);
V["set-permissions"] = () => page("Permissions", `${permRows()}<p class="note">${sim} These switches don't change your device.</p>`);
V["set-notify"] = () => page("Notifications", `<div class="list">${toggleRow("n_reminder", "Reminders", "At the time you chose")}${toggleRow("n_checkin", "Gentle check-ins", "At most once a day")}${toggleRow("lockText", "Show text on lock screen", "Others may be able to read it")}</div>`);
V["set-background"] = () => page("Background activity", `<div class="list">${toggleRow("background", "Run in the background", "Needed for the wake word")}${toggleRow("wake", "“Hey Nibo” wake word", "Shows a permanent notification")}</div>
  <div class="card small"><b>What you'll see on Android</b><p class="muted">“Nibo is listening for ‘Hey Nibo’” stays in your notifications while this is on.</p></div><p class="note">${sim} Nothing runs in the background from this page.</p>`);
V["set-battery"] = () => page("Battery", `<div class="list">${toggleRow("saver", "Pause listening below 15%", "Wake word turns off to save power")}</div>
  <div class="card small muted">Listening all day uses extra battery. How much depends on the phone, and hasn't been measured yet.</div>
  <div class="list"><div class="row"><div class="grow"><b>Unrestricted battery</b><span class="sub">Helps Android keep Nibo awake</span></div>${sw("battery", "Unrestricted battery", "perm")}</div></div>`);
V["set-access"] = () => page("Accessibility", `<div class="list">${toggleRow("large", "Larger text", "Makes words bigger")}${toggleRow("motion", "Animations", "Turn off to reduce movement")}${toggleRow("solid", "Solid panels", "Replace glass for easier reading")}${toggleRow("captions", "Captions", "Show words while talking")}</div>`);
V["set-look"] = () => page("Appearance", `<p class="section">Theme</p>${seg("theme", ["dark", "light", "system"], S.theme)}<div class="list">${toggleRow("solid", "Solid panels", "Less transparency")}${toggleRow("parallax", "Depth movement", "Nibo follows your finger")}</div>`);
V["set-about"] = () => page("About Nibo", `<div class="center"><img src="img/right.webp" alt="Nibo" width="220" height="220"><h2>Nibo</h2><p class="muted">Design prototype · version 0.1</p></div>
  <div class="list">${linkRow("grid", "Design system", "Colour, type and components", "design-system")}</div><div class="card small muted">Nothing here is connected to a microphone, a phone or an AI model. It shows how the app should look and behave.</div>`);

V.privacy = () => page("Privacy and security", `<div class="card"><div class="wrap"><span class="pill">${S.perm.mic ? '<span class="bead"></span>Microphone allowed' : '<span class="bead off"></span>Microphone off'}</span><span class="pill">${micStatus()}</span><span class="pill"><span class="bead off"></span>No session open</span></div><p class="small muted" style="margin-top:8px">${sim} These show app states, not your real device.</p></div>
  <p class="section">How your data is handled</p>${PRIVACY}
  <p class="section">Controls</p><div class="list">${toggleRow("wake", "Voice activation", "Wake with “Hey Nibo”")}${toggleRow("voicecheck", "Only my voice", "Ignore other speakers")}${toggleRow("history", "Save chat history", "Kept in your activity list")}${toggleRow("lockText", "Show text on lock screen", "Off keeps replies private")}</div>
  <p class="section">Before sensitive actions</p><div class="list"><div class="row"><div class="grow"><b>Always ask me</b><span class="sub">Calls, messages, deleting. This can't be turned off.</span></div><span class="pill">Locked on</span></div><div class="row"><div class="grow"><b>Payments and banking</b><span class="sub">Never available</span></div><span class="pill">Blocked</span></div></div>
  <div class="list">${linkRow("check", "Manage permissions", "Microphone and more", "set-permissions")}</div><button class="btn danger" data-act="clear-all">Delete my history</button>`);

V["design-system"] = () => page("Design system", `<p class="section">Colour</p><div class="swatches">${["bg", "solid", "ink", "muted", "violet", "blue", "cyan", "bead", "coral", "good", "glass", "line"].map((c) => `<div><i style="background:var(--${c})"></i>${c}</div>`).join("")}</div>
  <p class="section">Type</p><div class="card"><h1>Bricolage Grotesque</h1><p>Figtree for everything you read. <span class="muted">Muted for support.</span></p></div>
  <p class="section">Shape, blur and motion</p><div class="card small">Radius 12 / 20 / 28 / pill · Blur 22px on floating layers only · Press 140ms · Enter 320ms with a spring · Spacing in steps of 2 from 6 to 22</div>
  <p class="section">Buttons and chips</p><div class="wrap"><button class="btn primary small" data-act="demo">Primary</button><button class="btn soft small" data-act="demo">Soft</button><button class="btn danger small" data-act="demo">Danger</button><button class="chip" data-act="demo">Chip</button><button class="icon-btn" data-act="demo" aria-label="Icon button">${ic("plus")}</button></div>
  <p class="section">Status and loading</p><div class="wrap"><span class="pill"><span class="bead"></span>Ready</span><span class="pill"><span class="bead live"></span>Live</span><span class="pill"><span class="bead off"></span>Off</span>${sim}<span class="bubble"><span class="dots"><i></i><i></i><i></i></span></span></div>
  <div class="wave on" aria-hidden="true">${"<i></i>".repeat(20)}</div>
  <p class="section">Empty state</p>${empty("Nothing here yet", "Says what will appear and how to start.")}`);

/* ---------------------------------------------------------------- overlays */
let overlayDone = null, lastFocus = null;
function sheet(html, dialog = false, onClose = null) {
  const o = $("#overlay");
  if (o.hidden) lastFocus = document.activeElement;
  overlayDone = onClose;
  o.className = dialog ? "dialog" : "";
  o.innerHTML = `<div class="sheet glass" role="${dialog ? "alertdialog" : "dialog"}" aria-modal="true" tabindex="-1"><div class="grab"></div>${html}</div>`;
  o.hidden = false;
  $("#screen").inert = $("#nav").inert = true;
  $(".sheet", o).focus();
}
function closeSheet(cancelled = true) {
  const o = $("#overlay");
  if (o.hidden) return;
  o.hidden = true; o.innerHTML = "";
  $("#screen").inert = $("#nav").inert = false;
  const fn = overlayDone; overlayDone = null;
  if (cancelled && fn) fn();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus();
}
let okFn = null;
function confirm(title, text, ok, onOk, onCancel) {
  okFn = onOk;
  sheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="actions-row"><button class="btn soft" data-act="close">Cancel</button><button class="btn primary" data-act="ok">${ok}</button></div>`, true, onCancel);
}
const confirmCall = (who) => confirm(`Call ${who}?`, "This is a simulation, so no call is placed.", "Call", () => { addLog("action", `Called ${who}`, "Simulated, confirmed by you"); toast(`Calling ${who} (simulated)`); });
const confirmMessage = (who, body) => confirm(`Send to ${who}?`, `“${body}”`, "Send", () => { addLog("action", `Message to ${who}`, body); toast("Sent (simulated)"); });
const confirmClear = () => confirm("Delete your history?", "Chats and activity in this prototype will be removed.", "Delete", () => { S.log = []; S.chat = []; save(); render(false); toast("History deleted"); });

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ---------------------------------------------------------------- router */
const TABS = [["home", "Home", "home"], ["chat", "Chat", "chat"], ["actions", "Actions", "bolt"], ["activity", "Activity", "clock"], ["prefs", "Settings", "sliders"]];
const PARENT = { history: "chat", alarms: "actions", reminders: "actions", apps: "actions", media: "actions", phone: "actions", "screen-control": "actions",
  "character-lab": "home", privacy: "prefs", "design-system": "set-about" };
const route = () => { const h = location.hash.slice(1); return V[h] ? h : S.done ? "home" : "welcome"; };
let depth = 0, current = "";
function go(to, replace) {
  closeSheet(false);
  if (route() === to && location.hash) return render(false);
  if (replace) location.replace("#" + to); else { depth++; location.hash = to; }
}
function back() {
  if (depth > 0) { depth--; history.back(); return; }
  const r = route();
  go(OB.includes(r) ? OB[Math.max(0, OB.indexOf(r) - 1)] : PARENT[r] || (r.startsWith("set-") ? "prefs" : "home"), true);
}
function render(entering = true) {
  const r = route();
  const keep = !entering && $("#screen .scroll, #screen .home, #screen .ob .body");
  const top = keep ? keep.scrollTop : 0;
  const focus = !entering && document.activeElement && document.activeElement.dataset;
  const key = focus && focus.act ? `[data-act="${focus.act}"]` + ["key", "val", "id", "group", "step"].filter((k) => focus[k] !== undefined).map((k) => `[data-${k}="${focus[k]}"]`).join("") : null;
  $("#screen").innerHTML = `<div class="view ${entering ? "enter" : ""}">${V[r]()}</div>`;
  const sc = $("#screen .scroll, #screen .home, #screen .ob .body");
  if (sc && !entering) sc.scrollTop = top;
  if (key) { const el = $("#screen " + key); if (el) el.focus({ preventScroll: true }); }
  const nav = $("#nav");
  const tab = TABS.some((t) => t[0] === r) ? r : r.startsWith("set-") || r === "privacy" || r === "design-system" ? "prefs" : PARENT[r];
  nav.hidden = OB.includes(r) || r === "voice";
  nav.innerHTML = TABS.map(([to, label, icon]) => `<button data-act="go" data-to="${to}" ${tab === to ? 'aria-current="page"' : ""}>${ic(icon)}${label}</button>`).join("");
  if (r === "chat" && entering) { const m = $("#msgs"); m.scrollTop = m.scrollHeight; }
}
function onRoute() {
  const r = route();
  if (r === current) return;
  stopTimers(); closeSheet(false);
  if (current === "voice") endVoice();
  if (current === "screen-control") ui.step = -1;
  if (current === "character-lab" || current === "home") ui.mood = null;
  current = r;
  render();
  if (r === "voice") startVoice();
}
window.addEventListener("hashchange", onRoute);

/* ---------------------------------------------------------------- events */
const A = {
  go: (d) => go(d.to), back, close: () => closeSheet(), demo: () => toast("Button pressed"),
  ok: () => { const f = okFn; closeSheet(false); if (f) f(); },
  skip: () => { S.done = true; save(); go("home"); },
  obnext: () => { const i = OB.indexOf(route()); if (i === OB.length - 1) { S.done = true; save(); go("home"); } else go(OB[i + 1]); },
  enrol: () => {
    $("#wave").classList.add("on");
    const b = $('[data-act="enrol"]'); b.disabled = true; b.textContent = "Listening (simulated)…";
    later(() => { S.enrolled++; save(); render(false); }, 1100);
  },
  toggle: (d) => { S[d.group][d.key] = !S[d.group][d.key]; save(); applyLook(); render(false); },
  set: (d) => { S[d.key] = d.val; save(); applyLook(); render(false); if (d.key === "voice") toast(`${d.val} selected (no audio in prototype)`); },
  poke: () => {
    if (route() === "voice") return;
    setMood("happy"); toast(["Hehe, that tickles!", "Hi hi!", "You found my fluffy bit."][nextId++ % 3]);
    later(() => setMood(route() === "home" ? restMood() : "idle"), 2200);
  },
  moods: () => sheet(`<h2>How Nibo is feeling</h2><div class="wrap">${Object.keys(MOODS).map((m) => `<button class="chip" data-act="mood-home" data-val="${m}">${MOODS[m][1]}</button>`).join("")}</div><p class="small muted">Preview any state. In the app, Nibo changes on its own.</p>`),
  "mood-home": (d) => { ui.mood = d.val; closeSheet(false); setMood(d.val); },
  mood: (d) => { ui.mood = d.val; render(false); },
  look: (d) => sheet(`<img src="img/${d.img}.webp" alt="Nibo, ${d.img} view"><button class="btn soft" data-act="close">Close</button>`, true),
  ask: (d) => send(d.text),
  "chat-search": () => { ui.searching = !ui.searching; ui.chatQ = ""; render(false); if (ui.searching) $("#chatQ").focus(); },
  "chat-new": () => confirm("Start a new chat?", "The messages on this screen will be cleared.", "Start", () => { S.chat = []; save(); render(false); }),
  copy: (d) => { const text = S.chat[+d.i].text; const fail = () => toast("Couldn't copy. Select the text instead."); navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast("Copied"), fail) : fail(); },
  retry: (d) => { const q = S.chat[+d.i].q; S.chat.splice(+d.i, 1); reply(q); },
  unattach: () => { ui.attach = ""; render(false); },
  say: (d) => { if (V$.muted) return toast("Unmute first"); say(d.text); },
  mute: () => {
    V$.muted = !V$.muted;
    $("#muteBtn").setAttribute("aria-pressed", V$.muted);
    if (V$.muted) { stopTimers(); vSet("Muted", "idle"); $("#vYou").textContent = "Muted. Nibo can't hear you."; }
    else { vSet("Listening", "listening"); $("#vYou").textContent = "I'm listening. Pick something to say below."; const t = () => { if (!$("#vTime")) return; V$.sec++; $("#vTime").textContent = clock(V$.sec); later(t, 1000); }; later(t, 1000); }
  },
  end: () => { endVoice(); toast("Conversation ended"); back(); },
  "sheet-alarm": () => sheet(`<h2>New alarm</h2><form data-form="alarm" style="display:contents"><label for="aTime">Time</label><input class="field" id="aTime" type="time" required value="07:00"><label for="aLabel">Label</label><input class="field" id="aLabel" maxlength="40" placeholder="Wake up"><div class="actions-row"><button type="button" class="btn soft" data-act="close">Cancel</button><button class="btn primary">Save alarm</button></div></form>`),
  "sheet-reminder": () => sheet(`<h2>New reminder</h2><form data-form="reminder" style="display:contents"><label for="rWhat">Remind me to</label><input class="field" id="rWhat" required maxlength="60" placeholder="Water the plant"><label for="rWhen">When</label><select class="field" id="rWhen"><option>In 1 hour</option><option>This evening</option><option>Tomorrow morning</option></select><div class="actions-row"><button type="button" class="btn soft" data-act="close">Cancel</button><button class="btn primary">Save reminder</button></div></form>`),
  "alarm-toggle": (d) => { const a = S.alarms.find((x) => x.id === +d.id); a.on = !a.on; save(); render(false); },
  done: (d) => { const r = S.reminders.find((x) => x.id === +d.id); r.done = !r.done; save(); render(false); },
  del: (d) => confirm("Delete this?", "It can't be brought back.", "Delete", () => { S[d.kind] = S[d.kind].filter((x) => x.id !== +d.id); save(); render(false); toast("Deleted"); }),
  "open-app": (d) => { addLog("action", `Opened ${d.app}`, "Simulated app launch"); sheet(`<div class="center"><span class="avatar big" style="display:inline-block"></span><h2>Opening ${d.app}</h2><p class="muted">Simulated. The real app would switch to ${d.app} now.</p></div><button class="btn primary" data-act="close">Back to Nibo</button>`); },
  playpause: () => { ui.playing = !ui.playing; render(false); },
  track: (d) => { ui.track = (ui.track + +d.step + TRACKS.length) % TRACKS.length; render(false); },
  call: (d) => confirmCall(d.who),
  msg: (d) => sheet(`<h2>Message ${d.who}</h2><form data-form="msg" data-who="${d.who}" style="display:contents"><label for="mBody">Message</label><input class="field" id="mBody" required maxlength="160" value="I'm on my way"><div class="actions-row"><button type="button" class="btn soft" data-act="close">Cancel</button><button class="btn primary">Review</button></div></form>`),
  "run-task": () => { stopTimers(); runTask(0); },
  "stop-task": () => { stopTimers(); ui.step = -1; render(false); toast("Stopped"); },
  filter: (d) => { ui.filter = d.val; render(false); },
  detail: (d) => { const x = S.log.find((i) => i.id === +d.id); if (!x) return; sheet(`<h2>${esc(x.title)}</h2><p class="muted">${esc(x.sub)} · ${x.type}</p><div class="card">${esc(x.detail)}</div><div class="actions-row"><button class="btn soft" data-act="close">Close</button><button class="btn danger" data-act="del-log" data-id="${x.id}">Delete</button></div>`); },
  "del-log": (d) => confirm("Delete this entry?", "It can't be brought back.", "Delete", () => { S.log = S.log.filter((x) => x.id !== +d.id); save(); render(false); toast("Deleted"); }),
  "clear-all": confirmClear,
  revoice: () => { S.enrolled = 0; save(); go("voice-setup"); },
  "forget-voice": () => confirm("Delete your voiceprint?", "Nibo will stop checking that it's you.", "Delete", () => { S.enrolled = 0; save(); render(false); }),
  replay: () => go("welcome"),
  reset: () => confirm("Reset the prototype?", "Everything you changed here goes back to the start.", "Reset", () => { S = fresh(); save(); applyLook(); go("welcome"); }),
};
document.addEventListener("click", (e) => {
  if (e.target.id === "overlay") return closeSheet();
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  if (S.t.haptics && navigator.vibrate && navigator.userActivation && navigator.userActivation.isActive) navigator.vibrate(8);
  A[el.dataset.act](el.dataset);
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, kind = f.dataset.form, val = (id) => $("#" + id).value.trim();
  if (kind === "home" || kind === "chat") return send(val(kind + "Text"));
  if (kind === "alarm") { addAlarm(val("aTime"), val("aLabel") || "Alarm"); closeSheet(false); render(false); toast("Alarm saved (simulated)"); }
  if (kind === "reminder") { if (!val("rWhat")) return; addReminder(val("rWhat"), val("rWhen")); closeSheet(false); render(false); toast("Reminder saved (simulated)"); }
  if (kind === "msg") { const body = val("mBody"); if (body) confirmMessage(f.dataset.who, body); }
});
document.addEventListener("input", (e) => {
  const k = e.target.dataset.bind, v = e.target.value;
  if (!k) return;
  if (k === "name") { S.name = v.trim(); save(); }
  if (k === "speed") { S.speed = v; $("#speedVal").textContent = Number(v).toFixed(1) + "×"; save(); }
  if (k === "q") { ui.q = v; $("#actList").innerHTML = activityList(); }
  if (k === "chatQ") { ui.chatQ = v; refreshMessages(false); }
  if (k === "appQ") $("#appGrid").innerHTML = appGrid(v);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "file" && e.target.files[0]) { ui.attach = e.target.files[0].name; render(false); toast("Attached. The file stays on your device."); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
$("#phone").addEventListener("pointermove", (e) => {
  if (!S.t.parallax || !S.t.motion) return;
  const img = $("#screen .nibo img");
  if (!img) return;
  const r = $("#phone").getBoundingClientRect();
  img.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * 10 + "px");
  img.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * 8 + "px");
});

["front", "left", "right", "up", "back", "face"].forEach((n) => { new Image().src = `img/${n}.webp`; });
applyLook();
onRoute();
})();

// NiboVoice and NiboLipSync: real speech in and out where the browser or Claude offers it, never faked.
const caps = {};
const use = (name) => (window.claude?.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null));
// resolved early: dictation has to start synchronously inside a tap
["tts", "dictation", "sample"].forEach((n) => use(n).then((c) => { caps[n] = c; }));
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export const support = () => ({
  mic: caps.dictation ? "Claude dictation" : Recognition && !window.claude ? "browser speech recognition" : null,
  voice: caps.tts ? "Claude voice" : "speechSynthesis" in window ? "device voice" : null,
  ai: caps.sample ? "Claude" : null,
});

/* ---------- lip sync: letters to mouth shapes on a clock ---------- */
export function visemes(text, rate = 1) {
  const out = [];
  let t = 0;
  for (const ch of text.toLowerCase()) {
    let shape = { open: .22, wide: .2 }, dur = 58;
    if (/[.!?,;:]/.test(ch)) { shape = { closed: 1 }; dur = 240; }
    else if (/\s/.test(ch)) { shape = { closed: .35 }; dur = 45; }
    else if (/[a]/.test(ch)) { shape = { open: .95 }; dur = 85; }
    else if (/[ei y]/.test(ch)) { shape = { wide: .85, open: .2 }; dur = 75; }
    else if (/[o]/.test(ch)) { shape = { oo: .7, open: .35 }; dur = 85; }
    else if (/[uwq]/.test(ch)) { shape = { oo: 1 }; dur = 80; }
    else if (/[mbp]/.test(ch)) { shape = { closed: 1 }; dur = 70; }
    else if (/[fv]/.test(ch)) { shape = { closed: .6, wide: .4 }; }
    else if (/[^\x00-\x7f]/.test(ch)) { shape = { open: .3 + (ch.charCodeAt(0) % 5) * .13, oo: (ch.charCodeAt(0) % 3) * .2 }; dur = 80; }
    out.push({ t, shape, ch });
    t += dur / rate;
  }
  return { frames: out, length: t };
}

let current = null;
export function stopSpeaking() {
  const c = current;
  if (!c) return;
  c.cancel();
}

// returns a handle with mouth() for the render loop; onEnd fires exactly once
export function speak(text, { audible, rate, onEnd }) {
  stopSpeaking();
  const track = visemes(text, rate);
  let origin = performance.now(), done = false, timer = null, stopAudio = () => {};
  let waitingForAudio = false;
  const finish = (interrupted) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    current = null;
    onEnd?.(interrupted);
  };
  const silent = () => { waitingForAudio = false; origin = performance.now(); clearTimeout(timer); timer = setTimeout(() => finish(false), track.length + 300); };
  const handle = {
    audio: "none",
    cancel() { stopAudio(); finish(true); },
    mouth() {
      if (done || waitingForAudio) return { closed: 1 };
      const ms = performance.now() - origin;
      if (ms > track.length) return { closed: 1 };
      let i = 0;
      while (i < track.frames.length - 1 && track.frames[i + 1].t <= ms) i++;
      return track.frames[i].shape;
    },
  };
  current = handle;
  const heard = navigator.userActivation ? navigator.userActivation.hasBeenActive : true;

  if (audible && heard && caps.tts) {
    handle.audio = "claude";
    waitingForAudio = true;
    const off = caps.tts.onPosition?.(({ ms }) => { waitingForAudio = false; origin = performance.now() - ms; });
    stopAudio = () => { caps.tts.stop(); off?.(); };
    caps.tts.speak(text, { rate }).then(() => { off?.(); finish(false); }, () => { off?.(); if (current === handle) { handle.audio = "none"; silent(); } });
    timer = setTimeout(() => { if (waitingForAudio) { waitingForAudio = false; origin = performance.now(); } }, 2500);
  } else if (audible && heard && "speechSynthesis" in window && speechSynthesis.getVoices().length) {
    handle.audio = "device";
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate; u.pitch = 1.35;
    waitingForAudio = true;
    u.onstart = () => { waitingForAudio = false; origin = performance.now(); };
    u.onboundary = (e) => { const f = track.frames[e.charIndex]; if (f) origin = performance.now() - f.t; };
    u.onend = () => finish(false);
    u.onerror = () => { if (!done) { handle.audio = "none"; silent(); } };
    stopAudio = () => speechSynthesis.cancel();
    speechSynthesis.speak(u);
    // some browsers never fire events: fall back to the timed mouth
    timer = setTimeout(() => { if (waitingForAudio) { handle.audio = "none"; silent(); } }, 1500);
  } else silent();
  return handle;
}

/* ---------- listening ---------- */
export function listen({ lang, onText, onDone, onError }) {
  let final = "", partial = "", quiet = null, over = false, stop = () => {};
  const end = (error) => {
    if (over) return;
    over = true;
    clearTimeout(quiet);
    stop();
    error ? onError(error) : onDone((final || partial).trim());
  };
  const wait = (ms) => { clearTimeout(quiet); quiet = setTimeout(() => end(), ms); };

  if (caps.dictation) {
    const d = caps.dictation;
    const offs = [
      d.onPartial(({ text }) => { partial = `${final} ${text}`.trim(); onText(partial); wait(2200); }),
      d.onFinal(({ text }) => { final = `${final} ${text}`.trim(); partial = final; onText(final); wait(1500); }),
      d.onState(({ state }) => { if (state === "idle") setTimeout(() => end(), 150); }),
    ];
    stop = () => { offs.forEach((f) => typeof f === "function" && f()); d.stop().catch(() => {}); };
    d.start().then(() => wait(8000), (e) => end(e?.code === "not_granted" ? "denied" : "failed"));
  } else if (Recognition && !window.claude) {
    const r = new Recognition();
    r.lang = lang; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => { partial = [...e.results].map((x) => x[0].transcript).join(" "); onText(partial); };
    r.onerror = (e) => end(e.error === "not-allowed" ? "denied" : e.error === "no-speech" ? "silence" : "failed");
    r.onend = () => end();
    stop = () => { try { r.stop(); } catch { /* already stopped */ } };
    try { r.start(); } catch { end("failed"); }
  } else {
    setTimeout(() => end("unavailable"), 0);
  }
  return { stop: () => end(), cancel: () => { over = true; clearTimeout(quiet); stop(); } };
}

/* ---------- AI replies ---------- */
export async function think(history, name) {
  if (!caps.sample) return null;
  const system = `You are Nibo, a small furry fantasy creature who lives in ${name || "your friend"}'s phone: cheerful, curious, a little mischievous, honest. `
    + "Reply in the language of the last message, in at most three short spoken sentences, with no lists, markdown or emoji. "
    + "This is a prototype: you cannot set alarms, make calls, send messages, open apps or check the weather, so never claim you did. Never help with payments or banking.";
  const turns = history.slice(-8).map((m) => `${m.who === "me" ? "Friend" : "Nibo"}: ${m.text}`).join("\n");
  try {
    const { text } = await caps.sample(`${system}\n\nConversation so far:\n${turns}\nNibo:`, { cache: false, modelTier: "quick" });
    return text.trim() || null;
  } catch { return null; }
}

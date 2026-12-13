// NiboConversation logic. Pure functions of (text, clock) so it can be tested in Node.
import type { NiboActivity, NiboEmotion, RoomLights } from '@/types/character';

export interface ParsedTime { h: number; min: number; half: string; hint?: string }
export interface When { h: number; min: number; day: 'today' | 'tomorrow' }
export interface Reply {
  text: string;
  mood: NiboEmotion;
  ai?: boolean;
  room?: Partial<RoomLights>;
  activity?: NiboActivity;
  open?: 'game';
  remember?: { group: 'About you' | 'Preferences' | 'Goals'; text: string };
  save?: { kind: 'alarm' | 'reminder'; what: string; when: string };
}
interface Pending { kind: 'alarm' | 'reminder' | 'series'; what?: string; tomorrow: boolean; time?: ParsedTime; when?: When; confirm?: boolean }

const PAY = /\b(pay|payment|upi|bank|banking|transfer money|send money|buy|purchase|order|checkout|gpay|paytm|phonepe)\b/i;
const YES = /^\s*(yes|yeah|yep|sure|ok|okay|please|correct|do it|haan|avunu)\b/i;
// narrow on purpose: "play music" and "play with the dog" are not the game
const GAME = /^let'?s play( a game)?[.!]*$|^(can we |shall we )?play with me[.!?]*$|^(space game|game time)[.!]*$|\b(play|start|open)( a| the| our)?( space)? game\b/;
const NO = /^\s*(no|nope|cancel|never ?mind|stop|don'?t)\b/i;

export function parseTime(text: string): ParsedTime | null {
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?(?![\d])/i);
  if (!m) return null;
  const h = +m[1], min = +(m[2] || 0);
  if (h > 23 || min > 59) return null;
  return { h, min, half: (m[3] || "").toLowerCase().replace(/\./g, "") };
}

// Pick the day and 24h hour a person most likely means.
export function resolve(t: ParsedTime, { tomorrow, kind, now }: { tomorrow: boolean; kind: Pending["kind"]; now: Date }): When {
  let { h } = t;
  if (t.half === "pm" && h < 12) h += 12;
  else if (t.half === "am" && h === 12) h = 0;
  else if (!t.half && h >= 1 && h <= 11) {
    if (/morning/.test(t.hint || "")) { /* keep am */ }
    else if (/evening|night|tonight/.test(t.hint || "")) h += 12;
    else if (kind === "reminder") {
      const later = (x: number) => tomorrow || x * 60 + t.min > now.getHours() * 60 + now.getMinutes();
      if (tomorrow) h = h < 7 ? h + 12 : h;
      else if (!later(h) && later(h + 12)) h += 12;
    }
  }
  const past = !tomorrow && h * 60 + t.min <= now.getHours() * 60 + now.getMinutes();
  return { h, min: t.min, day: tomorrow || past ? "tomorrow" : "today" };
}

export const clockText = ({ h, min }: { h: number; min: number }) => `${h % 12 || 12}${min ? ":" + String(min).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;

export function createBrain({ now = () => new Date() }: { now?: () => Date } = {}) {
  let pending: Pending | null = null;
  const say = (text: string, mood: NiboEmotion = "happy", extra: Partial<Reply> = {}): Reply => ({ text, mood, ...extra });

  function ask(): Reply {
    const p = pending!;
    if (p.kind === "reminder" && !p.what) return say("Sure. What should I remind you about?", "listening");
    if (!p.time) return say(p.kind === "alarm" ? "Of course! What time should I wake you up?" : "When should I remind you?", "listening");
    const when = resolve(p.time, { tomorrow: p.tomorrow, kind: p.kind, now: now() });
    p.when = when; p.confirm = true;
    return say(p.kind === "alarm" ? `An alarm ${when.day} at ${clockText(when)}. Shall I?` : `Sure! Should I remind you ${when.day} at ${clockText(when)}?`, "listening");
  }
  function takeTime(text: string) {
    const t = parseTime(text);
    if (!t || !pending) return false;
    t.hint = text.toLowerCase();
    pending.time = t;
    return true;
  }

  function respond(input: string): Reply {
    const text = input.trim(), s = text.toLowerCase().replace(/^(hey |hi |ok )?nibo[,!.]?\s*/, "");
    if (PAY.test(s)) { pending = null; return say("I don't handle payments, banking or buying. That one has to be you.", "confused"); }
    const plain = s.replace(/’/g, "'");
    if (GAME.test(plain) && !/\b(remind|alarm|don'?t|not)\b/.test(plain)) { pending = null; return say("Yay! Space time. Help me dodge the rocks!", "excited", { open: "game" }); }

    const keep = text.match(/^(?:(?:hey |hi |ok )?nibo[,!.]?\s*)?(?:please )?remember(?: that)?\s+(?!to\b)([^?]{3,200}?)[.!]*$/i)?.[1];
    if (keep) {
      pending = null;
      const group = /\bi (really )?(like|love|prefer|enjoy|hate)\b|favou?rite/i.test(keep) ? "Preferences" : /\bi (want|plan|hope) to\b|\bmy goal\b/i.test(keep) ? "Goals" : "About you";
      return say("Got it. I'll remember that.", "happy", { remember: { group, text: keep } });
    }

    if (pending?.kind === "series") {
      pending = null;
      if (/\b(stay|don'?t|not now|later|no|nope|wait)\b/.test(s)) return say("Okay. I'd rather stay with you anyway.");
      if (YES.test(s) || /\b(go|watch|enjoy|sure)\b/.test(s)) return say("Yay! Thank you. Shout if you need me.", "excited", { room: { tv: true }, activity: "watch" });
    }
    if (pending) {
      if (NO.test(s)) { pending = null; return say("Okay, I've dropped it."); }
      if (pending.confirm && YES.test(s)) {
        const { kind, what = "", when = { h: 9, min: 0, day: "tomorrow" as const } } = pending; pending = null;
        const item = { kind: kind as "alarm" | "reminder", what: kind === "alarm" ? "Wake up" : what, when: `${when.day === "today" ? "Today" : "Tomorrow"}, ${clockText(when)}` };
        return say("Done! It's in our little schedule. This prototype can't ring yet, though.", "excited", { save: item });
      }
      if (/\btomorrow\b/.test(s)) pending.tomorrow = true;
      if (pending.kind === "reminder" && !pending.what && !/remind|alarm/.test(s)) { pending.what = text.replace(/^to\s+/i, ""); return ask(); }
      if (takeTime(s)) return ask();
      if (pending.confirm && /\btomorrow\b/.test(s)) return ask();
      pending = null; // they moved on to something else
    }

    if (/\balarm\b|wake me/.test(s)) {
      pending = { kind: "alarm", tomorrow: /\btomorrow\b/.test(s) };
      takeTime(s);
      return ask();
    }
    if (/\bremind/.test(s)) {
      const what = text.replace(/^.*?remind me\s*(to|about)?\s*/i, "")
        .replace(/\b(at|by)\s+\d{1,2}(:\d{2})?\s*([ap]\.?m\.?)?/i, "").replace(/\b(today|tomorrow|tonight|this evening|in the morning)\b/ig, "").replace(/[.!?]+$/, "").trim();
      pending = { kind: "reminder", what: /^remind/i.test(what) ? "" : what, tomorrow: /\btomorrow\b/.test(s) };
      const at = s.match(/\b(?:at|by)\s+(\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?)/);
      if (at) takeTime(`${at[1]} ${/evening|night|morning/.exec(s)?.[0] || ""}`);
      return ask();
    }

    let m;
    if (!/\bopen (?!the curtain)[a-z]/.test(s) || /curtain/.test(s)) {
      const r = roomRequest(s);
      if (r) return r;
    }
    if ((m = s.match(/\bopen\s+([a-z ]+)/))) return say(`In the Android app I'd open ${title(m[1])} for you. From this prototype I can't.`, "confused");
    if (/\bplay\b.*(music|song)|^play\b|pause (the )?music/.test(s)) return say("I can't reach your music from this prototype. The Android app is where I'll be able to.", "confused");
    if ((m = s.match(/\b(call|message|text)\s+([a-z]+)/))) return say(`I can't ${m[1] === "call" ? "place calls" : "send messages"} from here. In the app I'll check with you before I ever ${m[1] === "call" ? "call" : "message"} ${title(m[2])}.`, "confused");
    if (/weather|temperature|raining/.test(s)) return say("I don't have a weather source yet, so I won't guess. Is it nice out your window?", "confused");

    if (/^(nibo[!?.]*|come( here| back| on)?[!.]*|where are you\??|are you there\??|wake up[!.]*)$/.test(input.trim().toLowerCase().replace(/^(hey |hi |ok )?nibo[,!]?\s+(?=\S)/, ""))) return say("Coming! I'm right here.", "excited");
    if (/\b(stud(y|ies)|homework|read (a|your) book)\b/.test(s) && /\b(go|start|your|you|time)\b/.test(s)) return say("Okay, study time. I'll be at my desk.", "happy", { activity: "study" });
    if (/\b(drink|have|sip)\b.*\b(water|juice|something to drink)\b|\bhydrate\b|^drink\b/.test(s)) return say("Good idea. Water time!", "happy", { activity: "drink" });
    if (/\b(eat|snack|cookie|breakfast|lunch|dinner)\b/.test(s) && /\b(go|eat|have|your|you|something|time)\b/.test(s)) return say("Snack time! My favourite part of the day.", "excited", { activity: "eat" });
    const local =
      /what are you (doing|up to)/.test(s) ? say("Nothing much! I was just relaxing. What are we doing today?") :
      /how are you/.test(s) ? say("Bouncy! My curl is extra curly today. How about you?") :
      /i('m| am) (sad|tired|upset|not good|lonely)/.test(s) ? say("Oh. I'm right here. Do you want to tell me about it?", "sad") :
      /^(hi|hello|hey|namaste|vanakkam)\b/.test(s) || s === "" ? say("Hi! It's good to see you.") :
      /thank/.test(s) ? say("Any time!") : null;
    if (local) return local;
    // small talk that needs no answer
    if (/^(nothing( much| really| special)?|nm|not much|idk|i don'?t know|ok(ay)?|hmm+|fine|good|cool|nice|no|nope|yes|yeah)[.!]*$/.test(s)) return say("That's fine. I'm happy just sitting here with you.");

    const fallback = /godzilla/.test(s)
      ? say("Godzilla is a giant sea creature from Japanese films. He first appeared in 1954, woken by nuclear testing, and the story was a warning about those weapons.", "excited")
      : say("I can't answer that yet. Try a reminder, the lights, or ask what I'm doing.", "confused");
    return { ...fallback, ai: true };
  }

  // changes to Nibo's own virtual room; nothing here touches real devices
  function roomRequest(s: string): Reply | null {
    const off = /\b(off|out)\b/.test(s), dark = { ceiling: false, floor: false, bed: false };
    if (/\bsleep|nap\b|good ?night|bed ?time/.test(s)) return say("Okay. Lights down, I'll curl up on the bed. Sleep well.", "sleepy", { room: { ...dark, tv: false }, activity: "sleep" });
    if (/watch.*(tv|television|movie|something)|movie time/.test(s)) return say("Ooh, TV time! I'll get comfy on the sofa.", "happy", { room: { ...dark, tv: true }, activity: "watch" });
    if (/\b(tv|television)\b/.test(s)) {
      if (off && !/lights?\b.*\boff|off.*lights?/.test(s)) return say("TV's off.", "happy", { room: { tv: false }, activity: "idle" });
      const alsoDark = /lights?/.test(s) && off;
      return say(alsoDark ? "TV on, lights off. Cinema!" : "TV's on.", "happy", { room: alsoDark ? { ...dark, tv: true } : { tv: true }, activity: "watch" });
    }
    if (/cosy|cozy|romantic|warm light/.test(s)) return say("Cosy coming up. Just the two little lamps.", "happy", { room: { ceiling: false, floor: true, bed: true } });
    if (/curtain/.test(s)) { const shut = /close|shut|draw/.test(s); return say(shut ? "Curtains drawn." : "Curtains open. Look outside!", "happy", { room: { curtains: shut } }); }
    if (/(floor|standing) ?lamp/.test(s)) return say(off ? "Floor lamp off." : "Floor lamp on.", "happy", { room: { floor: !off } });
    if (/(bed ?side|bed) ?(lamp|light)/.test(s)) return say(off ? "Bedside lamp off." : "Bedside lamp on.", "happy", { room: { bed: !off } });
    if (/\blights?\b/.test(s)) return off || /dark/.test(s) ? say("All the lights in my room are off.", "happy", { room: dark }) : say("Big light on!", "happy", { room: { ceiling: true } });
    if (/make it (morning|day|evening|night)/.test(s)) { const time = s.match(/make it (morning|day|evening|night)/)![1] as RoomLights["time"]; return say(`It's ${time} in my room now.`, "happy", { room: { time } }); }
    if (/sit (down|on)|relax|sofa/.test(s)) return say("Don't mind if I do.", "happy", { activity: "relax" });
    if (/\b(go to work|do some work|your desk|computer)\b/.test(s)) return say("Back to my very important typing.", "happy", { activity: "work" });
    return null;
  }

  const title = (w: string) => w.trim().replace(/\b\w/g, (c: string) => c.toUpperCase());
  // Nibo starts this one itself
  function askSeries(): Reply {
    pending = { kind: "series", tomorrow: false };
    return say("Ooh, it's time for my favourite series! Can I go and watch?", "excited");
  }

  return { respond, askSeries, reset() { pending = null; }, get pending() { return pending; } };
}

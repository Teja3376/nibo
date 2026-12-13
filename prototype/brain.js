// Scripted stand-in for the real AI. Pure text in, plan out, so it can be tested in Node.
(function (root) {
  const PAY = /\b(pay|payment|upi|bank|banking|transfer money|send money|buy|purchase|order|checkout|gpay|paytm|phonepe)\b/i;

  function time(text) {
    const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i);
    if (!m) return null;
    let h = +m[1];
    const min = m[2] || "00", ap = (m[3] || "").toLowerCase().replace(/\./g, "");
    if (h > 23 || +min > 59) return null;
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    return String(h).padStart(2, "0") + ":" + min;
  }

  function plan(input) {
    const t = input.trim(), s = t.toLowerCase();
    // payments are checked first so no later rule can act on them
    if (PAY.test(s)) return { kind: "blocked", mood: "confused", text: "I don't handle payments, banking or buying. You'll need to do that one yourself." };
    if (/godzilla/.test(s)) return { kind: "godzilla", mood: "excited", text: "Godzilla is a giant sea creature from Japanese films. He first appeared in 1954, woken by nuclear testing, and his story was a warning about those weapons." };
    if (/\balarm|wake me/.test(s)) {
      const at = time(s);
      return at ? { kind: "alarm", at, mood: "happy", text: `Done. Your alarm is set for ${at}.` }
                : { kind: "ask", mood: "confused", text: "What time should the alarm ring?" };
    }
    if (/remind/.test(s)) {
      const what = t.replace(/^.*?remind me( to)?\s*/i, "").replace(/[.!?]+$/, "") || "Something important";
      return { kind: "reminder", what, mood: "happy", text: `I'll remind you: ${what}.` };
    }
    let m;
    if ((m = s.match(/\bcall\s+([a-z]+)/))) return { kind: "call", who: cap(m[1]), mood: "idle", text: `Ready to call ${cap(m[1])}. Please confirm.` };
    if ((m = s.match(/\b(?:message|text|whatsapp)\s+([a-z]+)\s*(.*)/))) {
      const body = m[2].replace(/^(that|saying)\s+/, "") || "I'll call you soon";
      return { kind: "message", who: cap(m[1]), body: cap(body), mood: "idle", text: `Here's the message for ${cap(m[1])}. I'll send it only if you say yes.` };
    }
    if (/\bdelete\b|\bclear\b/.test(s)) return { kind: "delete", mood: "confused", text: "Deleting can't be undone, so please confirm." };
    if (/\bplay\b|\bsong\b|\bmusic\b/.test(s)) return { kind: "music", mood: "excited", text: "Playing something cheerful." };
    if ((m = s.match(/\bopen\s+([a-z ]+)/))) return { kind: "open", app: cap(m[1].trim()), mood: "happy", text: `Opening ${cap(m[1].trim())}.` };
    if (/good ?night|sleep/.test(s)) return { kind: "chat", mood: "sleepy", text: "Good night. I'll be quiet until you call me." };
    if (/\b(hi|hello|hey|namaste|namaskaram|vanakkam)\b/.test(s)) return { kind: "chat", mood: "happy", text: "Hi! It's good to hear from you. What are we doing today?" };
    if (/joke/.test(s)) return { kind: "chat", mood: "excited", text: "Why did the creature sit on the clock? It wanted to be on time. I'm still practising." };
    if (/how are you/.test(s)) return { kind: "chat", mood: "happy", text: "Bouncy! My curl is extra curly today. How are you?" };
    return { kind: "unknown", mood: "confused", text: "I'm only a prototype, so I don't know that one yet. Try an alarm, a reminder, a call, music or Godzilla." };
  }

  function cap(w) { return w ? w[0].toUpperCase() + w.slice(1) : w; }

  root.NiboBrain = { plan, time };
  if (typeof module !== "undefined") module.exports = root.NiboBrain;
})(typeof window !== "undefined" ? window : globalThis);

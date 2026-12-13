// Letters to mouth shapes on a clock. A fallback, not true lip sync: it follows the text, not the audio.
export type Mouth = Partial<Record<'closed' | 'open' | 'oo' | 'wide', number>>;
export interface Frame {
  t: number;
  shape: Mouth;
}

export function visemes(text: string, rate = 1): { frames: Frame[]; length: number } {
  const frames: Frame[] = [];
  let t = 0;
  for (const ch of text.toLowerCase()) {
    let shape: Mouth = { open: 0.22, wide: 0.2 };
    let dur = 58;
    if (/[.!?,;:]/.test(ch)) { shape = { closed: 1 }; dur = 240; }
    else if (/\s/.test(ch)) { shape = { closed: 0.35 }; dur = 45; }
    else if (ch === 'a') { shape = { open: 0.95 }; dur = 85; }
    else if (/[eiy]/.test(ch)) { shape = { wide: 0.85, open: 0.2 }; dur = 75; }
    else if (ch === 'o') { shape = { oo: 0.7, open: 0.35 }; dur = 85; }
    else if (/[uwq]/.test(ch)) { shape = { oo: 1 }; dur = 80; }
    else if (/[mbp]/.test(ch)) { shape = { closed: 1 }; dur = 70; }
    else if (/[fv]/.test(ch)) { shape = { closed: 0.6, wide: 0.4 }; }
    else if (ch.charCodeAt(0) > 127) { shape = { open: 0.3 + (ch.charCodeAt(0) % 5) * 0.13, oo: (ch.charCodeAt(0) % 3) * 0.2 }; dur = 80; }
    frames.push({ t, shape });
    t += dur / rate;
  }
  return { frames, length: t };
}

export function mouthAt(track: { frames: Frame[]; length: number }, ms: number): Mouth {
  if (ms > track.length) return { closed: 1 };
  let i = 0;
  while (i < track.frames.length - 1 && track.frames[i + 1].t <= ms) i++;
  return track.frames[i]?.shape ?? { closed: 1 };
}

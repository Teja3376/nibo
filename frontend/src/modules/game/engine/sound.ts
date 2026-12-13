// Short effects made on the spot with Web Audio, so there are no sound files to ship.
export type GameEvent = 'star' | 'shield' | 'laser' | 'zap' | 'shield-break' | 'crash';

// [wave, from Hz, to Hz, seconds, loudness]
const TONES: Record<Exclude<GameEvent, 'crash'>, [OscillatorType, number, number, number, number]> = {
  star: ['sine', 880, 1320, 0.1, 0.12],
  shield: ['triangle', 330, 660, 0.25, 0.18],
  laser: ['sawtooth', 1200, 220, 0.35, 0.12],
  zap: ['square', 700, 120, 0.12, 0.08],
  'shield-break': ['triangle', 500, 90, 0.3, 0.22],
};

export function createSound() {
  let audio: AudioContext | null = null;
  let on = false;
  // browsers only start audio after a touch, so this runs from the drag as well as the mute button
  const wake = () => {
    if (!on) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  };
  return {
    wake,
    setOn(next: boolean) { on = next; wake(); },
    play(event: GameEvent) {
      if (!on || !audio) return;
      const now = audio.currentTime;
      const gain = audio.createGain();
      gain.connect(audio.destination);
      if (event === 'crash') {
        // a burst of noise that dies away
        const buffer = audio.createBuffer(1, audio.sampleRate * 0.6, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
        const noise = audio.createBufferSource();
        noise.buffer = buffer;
        gain.gain.value = 0.35;
        noise.connect(gain);
        noise.start(now);
        return;
      }
      const [type, from, to, seconds, loud] = TONES[event];
      const tone = audio.createOscillator();
      tone.type = type;
      tone.frequency.setValueAtTime(from, now);
      tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
      gain.gain.setValueAtTime(loud, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      tone.connect(gain);
      tone.start(now);
      tone.stop(now + seconds);
    },
    dispose() { void audio?.close(); audio = null; },
  };
}

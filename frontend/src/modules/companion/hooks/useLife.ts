import { useEffect, useRef } from 'react';

import { useCompanionStore } from '@/store/companionStore';
import { usePreferences } from '@/store/preferencesStore';
import type { NiboActivity, RoomLights } from '@/types/character';

type Plan = [NiboActivity, number];

// what Nibo does by itself, and for how long (seconds)
export const dayPlan = (hour: number): Plan[] =>
  hour >= 22 || hour < 6
    ? [['watch', 40], ['drink', 14], ['sleep', 60], ['idle', 12], ['sleep', 60]]
    : [['relax', 22], ['drink', 14], ['study', 35], ['idle', 12], ['watch', 40], ['eat', 14], ['work', 25], ['drink', 14], ['sleep', 30]];

// said while at the table, to look after you too
const REMARKS: Partial<Record<NiboActivity, string[]>> = {
  drink: ['Ahh, that’s good. You should drink some water too. Stay hydrated!', 'Water break! Have a sip with me, okay?'],
  eat: ['Yum! Have you eaten something? Don’t skip your meals.', 'Cookie time. Remember to eat properly too!'],
};

const forActivity = (activity: NiboActivity): Partial<RoomLights> | null =>
  activity === 'watch' ? { tv: true }
  : activity === 'study' ? { floor: true }
  : activity === 'sleep' ? { ceiling: false, floor: false, tv: false, bed: true }
  : null;

const FIRST = 25;
const SERIES_AFTER = 75;
const SERIES_AGAIN = 300;

// start doing something, using the room the way that activity needs; what was there before is remembered
export const startActivity = (to: NiboActivity, together = false) => {
  const { lights, borrowed, set } = useCompanionStore.getState();
  const original = borrowed ?? lights;
  const change = forActivity(to);
  set({ activity: to, emotion: null, asking: false, together, you: '', says: '', lights: change ? { ...original, ...change } : original, borrowed: change ? original : null });
};

// Left alone, Nibo lives: it changes what it is doing, uses the room, and now and then asks to watch its show.
export const useLife = (active: boolean, askSeries: () => void, remark: (text: string) => void) => {
  const wander = usePreferences((s) => s.wander);
  const state = useCompanionStore((s) => s.state);
  const ask = useRef(askSeries);
  const say = useRef(remark);
  const activity = useCompanionStore((s) => s.activity);
  const nextSeries = useRef(0);
  useEffect(() => { ask.current = askSeries; say.current = remark; });

  useEffect(() => {
    // once Nibo has walked over and had a sip or a bite
    const lines = REMARKS[activity];
    if (!lines || state !== 'idle') return;
    const timer = setTimeout(() => say.current(lines[Math.floor(Math.random() * lines.length)]), 5500);
    return () => clearTimeout(timer);
  }, [activity, state]);

  useEffect(() => {
    if (!active || !wander || state !== 'idle') return;
    if (!nextSeries.current) nextSeries.current = Date.now() + SERIES_AFTER * 1000;
    let step = Math.floor(Math.random() * 3);
    let timer: ReturnType<typeof setTimeout>;
    const next = (seconds: number) => {
      timer = setTimeout(() => {
        const { activity, asking, set } = useCompanionStore.getState();
        if (asking) { set({ asking: false }); return next(20); } // no answer: drop the question
        if (Date.now() >= nextSeries.current && activity !== 'watch') {
          nextSeries.current = Date.now() + SERIES_AGAIN * 1000;
          return ask.current();
        }
        const plan = dayPlan(new Date().getHours());
        const [to, stay] = plan[step++ % plan.length];
        startActivity(to);
        next(stay);
      }, seconds * 1000);
    };
    // if you asked it to watch or sleep, let it, for a good while
    const current = useCompanionStore.getState().activity;
    next(current === 'watch' || current === 'sleep' ? 150 : FIRST);
    return () => clearTimeout(timer);
  }, [active, wander, state]);
};

import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { createBrain } from '@/modules/conversation/brain';
import { FIRST_HELLO, hello, welcomeLine } from '@/modules/conversation/welcome';
import { useConversationActions } from '@/modules/history/hooks/useConversations';
import { useMemoryActions } from '@/modules/memory/hooks/useMemories';
import { useScheduleActions } from '@/modules/schedule/hooks/useSchedule';
import { useSpeech } from '@/modules/voice/hooks/useSpeech';
import { askNibo } from '@/services/api';
import { useCompanionStore } from '@/store/companionStore';
import { usePreferences } from '@/store/preferencesStore';

export const useConversation = () => {
  const set = useCompanionStore((s) => s.set);
  const setLights = useCompanionStore((s) => s.setLights);
  const [brain] = useState(() => createBrain());
  const { speak, stop } = useSpeech();
  const { addTurn } = useConversationActions();
  const { add } = useScheduleActions();
  const { add: keep } = useMemoryActions();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fade = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turn = useRef(0); // a late AI answer must not talk over what came after it

  const ask = (text: string) => {
    set({ state: 'speaking', says: text });
    speak(text, () => set({ state: 'idle' }));
  };

  // anything Nibo switched on for itself goes back when it is called away
  const comeBack = () => {
    const { borrowed } = useCompanionStore.getState();
    if (borrowed) set({ lights: borrowed, borrowed: null });
  };

  // a tap: wherever it is, Nibo comes over
  const call = () => {
    const wasAsleep = useCompanionStore.getState().activity === 'sleep';
    interrupt();
    comeBack();
    set({ activity: 'idle', asking: false, together: false, emotion: wasAsleep ? 'sleepy' : 'happy', you: '' });
    say(wasAsleep ? 'Mm… hello. I was dreaming about biscuits.' : 'Yes? I’m here!');
  };

  const askSeries = () => {
    interrupt();
    comeBack();
    const question = brain.askSeries();
    set({ activity: 'idle', asking: true, emotion: question.mood, you: '' });
    ask(question.text);
  };

  // a passing comment: Nibo carries on with what it is doing while it speaks
  const remark = (text: string) => {
    if (fade.current) clearTimeout(fade.current);
    set({ you: '', says: text });
    speak(text, () => { fade.current = setTimeout(() => set({ says: '' }), 5000); });
  };

  const interrupt = () => {
    turn.current += 1;
    if (timer.current) clearTimeout(timer.current);
    if (fade.current) clearTimeout(fade.current);
    stop();
    set({ state: 'idle' });
  };

  const say = (text: string, after?: () => void) => {
    set({ state: 'speaking', says: text });
    speak(text, () => {
      set({ state: 'idle' });
      after?.();
      fade.current = setTimeout(() => set({ you: '', says: '' }), 6000);
    });
  };

  // finishes the first meeting, with a name or without one
  const meet = (name: string) => {
    interrupt();
    usePreferences.getState().set({ name, onboarded: true });
    set({ emotion: 'excited', you: '' });
    say(welcomeLine(name));
  };

  const send = (text: string) => {
    interrupt();
    const wasAsleep = useCompanionStore.getState().activity === 'sleep';
    comeBack();
    set({ state: 'thinking', activity: 'idle', asking: false, together: false, you: text, says: '' });
    // replies are local for now; the backend AI orchestrator replaces this step
    const mine = turn.current;
    timer.current = setTimeout(async () => {
      let reply = brain.respond(text);
      // only what the rules could not answer goes out; payments are already refused above
      if (reply.ai) {
        try {
          reply = { ...reply, text: await askNibo(text), mood: 'happy' };
        } catch (e) {
          // keep the built-in answer; log the reason only, never what was said
          console.warn('AI reply failed:', e instanceof Error ? e.message : 'unknown');
        }
        if (mine !== turn.current) return;
      }
      if (reply.remember) {
        if (usePreferences.getState().remember) keep.mutate({ ...reply.remember, source: 'You told Nibo' });
        else reply = { ...reply, text: 'Remembering is switched off, so I won’t keep that.', mood: 'confused' };
      }
      if (reply.room) setLights(reply.room);
      const saved = reply.save;
      if (saved) add.mutate({ kind: saved.kind, what: saved.what, when: saved.when });
      if (usePreferences.getState().saveHistory) addTurn.mutate({ me: text, nibo: reply.text });
      set({ emotion: reply.mood });
      // "let's watch" means together; a plain "ok, go" lets Nibo watch on its own
      const together = reply.activity === 'watch' && /\blet'?s\b|\bwith (me|you)\b|together/i.test(text.replace(/’/g, "'"));
      say(wasAsleep && !reply.activity ? `Mm… I was napping. ${reply.text}` : reply.text, () => {
        if (reply.activity) set({ activity: reply.activity, together });
        if (reply.open === 'game') router.navigate('/game');
      });
    }, 600);
  };

  const greet = () => {
    const { onboarded, name } = usePreferences.getState();
    set({ state: 'greeting', you: '' });
    // on the very first visit the hello stays on screen while the setup card is up
    timer.current = setTimeout(() => (onboarded ? say(hello(name, new Date().getHours())) : ask(FIRST_HELLO)), 700);
  };

  return { send, greet, interrupt, meet, call, askSeries, remark };
};

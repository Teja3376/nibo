import * as Speech from 'expo-speech';
import { useEffect, useRef } from 'react';

import { useCompanionStore } from '@/store/companionStore';
import { usePreferences } from '@/store/preferencesStore';

let nextId = 0;

// Speaks with the phone's own voice. The mouth runs only between onStart and the end of the audio.
export const useSpeech = () => {
  const set = useCompanionStore((s) => s.set);
  const turn = useRef(0);

  const stop = () => {
    turn.current += 1;
    Speech.stop();
    set({ speech: null });
  };

  const speak = (text: string, onDone: () => void) => {
    stop();
    const id = ++nextId;
    const mine = turn.current;
    const finish = () => {
      if (mine !== turn.current) return;
      set({ speech: null });
      onDone();
    };
    const { speak: aloud, rate } = usePreferences.getState();
    if (!aloud) {
      set({ speech: { id, text } });
      setTimeout(finish, (text.length * 65) / rate);
      return;
    }
    Speech.speak(text, {
      pitch: 1.35,
      rate,
      onStart: () => { if (mine === turn.current) set({ speech: { id, text } }); },
      onDone: finish,
      // a phone without a voice still shows the words and a short mouth movement
      onError: () => {
        if (mine !== turn.current) return;
        set({ speech: { id, text } });
        setTimeout(finish, text.length * 65);
      },
    });
  };

  useEffect(() => () => { Speech.stop(); }, []);

  return { speak, stop };
};

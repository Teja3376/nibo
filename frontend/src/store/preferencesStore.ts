import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

// Synchronous reads, so saved preferences exist before the first screen decides whether to show onboarding.
// A browser preview may refuse SQLite; it then keeps preferences in localStorage.
const storage: StateStorage = {
  getItem: (key) => { try { return Storage.getItemSync(key); } catch { return globalThis.localStorage?.getItem(key) ?? null; } },
  setItem: (key, value) => { try { Storage.setItemSync(key, value); } catch { globalThis.localStorage?.setItem(key, value); } },
  removeItem: (key) => { try { Storage.removeItemSync(key); } catch { globalThis.localStorage?.removeItem(key); } },
};

export interface Preferences {
  onboarded: boolean;
  /** the first-launch opening has been seen */
  opened: boolean;
  name: string;
  /** typed at the first meeting; stays on this phone */
  age: string;
  languages: string[];
  personality: 'Playful' | 'Calm' | 'Direct';
  greet: boolean;
  speak: boolean;
  rate: number;
  captions: boolean;
  wander: boolean;
  reminders: boolean;
  checkIns: boolean;
  saveHistory: boolean;
  remember: boolean;
  model: 'OpenAI' | 'Gemini';
  /** the space game: best score, runs played and stars collected, ever */
  best: number;
  runs: number;
  stars: number;
  /** off until the player turns it on */
  gameSound: boolean;
}

interface PreferencesState extends Preferences {
  set: (patch: Partial<Preferences>) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      onboarded: false,
      opened: false,
      name: '',
      age: '',
      languages: ['English'],
      personality: 'Playful',
      greet: true,
      speak: false, // muted for now, at the owner's request
      rate: 1,
      captions: true,
      wander: true,
      reminders: true,
      checkIns: false,
      saveHistory: true,
      remember: true,
      model: 'OpenAI',
      best: 0,
      runs: 0,
      stars: 0,
      gameSound: false,
      set: (patch) => set(patch),
    }),
    // version 1 mutes the voice once for installs that had it on; Settings > Voice turns it back on
    { name: 'nibo-preferences', storage: createJSONStorage(() => storage), version: 1, migrate: (saved) => ({ ...(saved as Preferences), speak: false }) as PreferencesState },
  ),
);

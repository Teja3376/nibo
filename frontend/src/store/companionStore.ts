import { create } from 'zustand';
import type { NiboActivity, NiboEmotion, NiboState, RoomLights, Speech } from '@/types/character';

interface CompanionState {
  state: NiboState;
  activity: NiboActivity;
  emotion: NiboEmotion | null;
  lights: RoomLights;
  speech: Speech | null;
  /** Nibo has a question of its own on screen */
  asking: boolean;
  /** you are sitting beside Nibo, watching TV */
  together: boolean;
  /** the room as it was before Nibo changed it for itself, to put back afterwards */
  borrowed: RoomLights | null;
  you: string;
  says: string;
  set: (patch: Partial<Omit<CompanionState, 'set' | 'setLights'>>) => void;
  setLights: (changes: Partial<RoomLights>) => void;
}

export const useCompanionStore = create<CompanionState>((set) => ({
  state: 'idle',
  activity: 'idle',
  emotion: null,
  lights: { ceiling: true, floor: true, bed: false, tv: false, curtains: false, time: 'auto' }, // a warm, bright welcome, even at night
  speech: null,
  asking: false,
  together: false,
  borrowed: null,
  you: '',
  says: '',
  set: (patch) => set(patch),
  setLights: (changes) => set((s) => ({ lights: { ...s.lights, ...changes } })),
}));

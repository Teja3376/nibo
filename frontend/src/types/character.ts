import type { GameId } from '@/modules/game/constants/games';

// The only vocabulary conversation (and later the AI backend) may use to move Nibo or change the room.
export type NiboActivity = 'idle' | 'relax' | 'watch' | 'work' | 'study' | 'sleep' | 'drink' | 'eat';
export type NiboState = 'idle' | 'greeting' | 'listening' | 'thinking' | 'speaking';
export type NiboEmotion = 'happy' | 'excited' | 'confused' | 'sad' | 'sleepy' | 'listening';
export type TimeOfDay = 'auto' | 'morning' | 'day' | 'evening' | 'night';

export interface RoomLights {
  ceiling: boolean;
  floor: boolean;
  bed: boolean;
  tv: boolean;
  curtains: boolean;
  time: TimeOfDay;
}

export type CharacterEvent =
  | { type: 'state'; state: NiboState }
  | { type: 'emotion'; emotion: NiboEmotion }
  | { type: 'activity'; activity: NiboActivity }
  | { type: 'lights'; changes: Partial<RoomLights> }
  | { type: 'speech'; id: number; text: string }
  | { type: 'speech-end' };

/** Things in the room that can be tapped. */
export type FurnitureThing = 'floor' | 'bed' | 'ceiling' | 'tv' | 'curtains' | 'sleep' | 'study' | 'relax' | 'drink';
export type RoomThing = FurnitureThing | `game:${GameId}`;

export interface Speech {
  id: number;
  text: string;
}

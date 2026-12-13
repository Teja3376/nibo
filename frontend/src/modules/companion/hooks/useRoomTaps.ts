import { startActivity } from '@/modules/companion/hooks/useLife';
import { useCompanionStore } from '@/store/companionStore';
import type { FurnitureThing } from '@/types/character';

const NAMES = { floor: 'Floor lamp', bed: 'Bedside lamp', ceiling: 'Ceiling light', tv: 'TV', curtains: 'Curtains' } as const;

// Tapping the room: lamps, TV and curtains switch; bed and desk send Nibo there; the sofa is TV time together.
export const useRoomTaps = (notify: (text: string) => void) => (thing: FurnitureThing) => {
  if (thing === 'drink') {
    startActivity('drink');
    return notify('Water break');
  }
  if (thing === 'relax') {
    startActivity('watch', true);
    return notify('TV time together');
  }
  if (thing === 'sleep' || thing === 'study') {
    startActivity(thing);
    return notify(thing === 'sleep' ? 'Bedtime for Nibo' : 'Nibo is off to study');
  }
  const { lights, borrowed, set } = useCompanionStore.getState();
  const on = !lights[thing];
  // a switch you touched is yours: it stays that way even if Nibo had borrowed the room
  set({ lights: { ...lights, [thing]: on }, borrowed: borrowed ? { ...borrowed, [thing]: on } : null });
  notify(thing === 'curtains' ? `Curtains ${on ? 'closed' : 'open'}` : `${NAMES[thing]} ${on ? 'on' : 'off'}`);
};

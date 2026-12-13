import * as Haptics from 'expo-haptics';

import type { GameEvent } from './engine/sound';

// Felt, not heard: the phone's own touch feedback settings still apply. Stars stay quiet in the hand.
export function feel(event: GameEvent) {
  const done =
    event === 'crash' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : event === 'shield-break' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
    : event === 'laser' || event === 'shield' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    : event === 'zap' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : null;
  done?.catch(() => {}); // a phone without a motor is fine
}

// Nibo's first meeting and everyday hellos. Pure, so they are testable.
export const FIRST_HELLO = 'Hey! I’m Nibo. It’s lovely to meet you. Let’s set up our little room.';

export const welcomeLine = (name: string) => `${name ? `Lovely to meet you, ${name}!` : 'No problem. It’s lovely to meet you!'} Talk to me any time. Tap my lamps to switch them.`;

export const SUGGESTIONS = ['What are you doing?', 'Make the room cosy', 'Let’s watch TV'];

export function hello(name: string, hour: number, pick = Math.random()): string {
  const who = name ? `, ${name}` : '';
  const lines =
    hour < 5 || hour >= 22 ? [`Still up${who}? I’m here.`, `Hey${who}. Quiet night, isn’t it?`]
    : hour < 12 ? [`Morning${who}! Did you sleep well?`, `Good morning${who}. What’s first today?`]
    : hour < 17 ? [`Hey${who}! How’s your day going?`, `Oh, hi${who}! I was just thinking about you.`]
    : [`Evening${who}. How was today?`, `You’re back${who}! Come sit with me.`];
  return lines[Math.floor(pick * lines.length) % lines.length];
}

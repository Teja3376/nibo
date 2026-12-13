// Every game Nibo can play. Each one gets its own card on the floor of the room.
export const GAMES = [{ id: 'space', title: 'Space Dodge', route: '/game' }] as const;

export type GameId = (typeof GAMES)[number]['id'];

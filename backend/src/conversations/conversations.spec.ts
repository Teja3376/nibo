import { group } from './conversations.js';

test('turns half an hour apart start a new conversation, newest first', () => {
  const at = (min: number) => new Date(Date.UTC(2026, 0, 1, 10, min));
  const out = group([
    { id: 'a', me: 'one', nibo: '1', createdAt: at(0) },
    { id: 'b', me: 'two', nibo: '2', createdAt: at(10) },
    { id: 'c', me: 'three', nibo: '3', createdAt: at(50) },
  ]);
  expect(out.map((c) => [c.title, c.messages.length])).toEqual([['three', 2], ['one', 4]]);
});

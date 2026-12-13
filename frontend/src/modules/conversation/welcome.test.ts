import { hello } from './welcome';

test('greets by time of day, with or without a name', () => {
  expect(hello('', 8, 0)).toBe('Morning! Did you sleep well?');
  expect(hello('Sam', 23, 0)).toContain('Sam');
  expect(hello('Sam', 19, 0)).not.toBe(hello('Sam', 19, 0.9));
});

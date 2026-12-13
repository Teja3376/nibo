import { getProject } from '@theatre/core';

import { timelines } from './theatre';

// the real library needs a browser; this keeps its one rule: a name can't be created twice
jest.mock('@theatre/core', () => {
  const names = new Set<string>();
  return {
    getProject: jest.fn((name: string) => {
      if (names.has(name)) throw new Error('getProject called twice');
      names.add(name);
      return { name };
    }),
  };
});

const state = (revision: string) => ({ definitionVersion: '0.4.0', revisionHistory: [revision] });

test('rebuilding the room reuses the project, and changed timelines get a new one', () => {
  expect(timelines('Test', state('a'))).toBe(timelines('Test', state('a')));
  expect(timelines('Test', state('b'))).not.toBe(timelines('Test', state('a')));
  expect(getProject).toHaveBeenCalledTimes(2);
});

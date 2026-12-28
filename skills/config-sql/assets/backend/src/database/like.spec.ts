import { contains } from './like.js';

it.each([
  ['café', '%café%'],
  ['100%', '%100!%%'],
  ['a_b!', '%a!_b!!%'],
  ['', '%%'],
])('contains(%j) é %j', (text, expected) => {
  expect(contains(text)).toBe(expected);
});

import { expect, test } from '@playwright/test';
import { initials } from '../src/lib/initials';
import { toJsonLd } from '../src/lib/structured-data';

test('structured data cannot close the script element it is serialised into', () => {
  const data = { name: '</script><!--', nested: ['<b>x</b>'] };

  const json = toJsonLd(data);

  expect(json).not.toContain('<');
  expect(JSON.parse(json)).toEqual(data);
});

for (const { title, name, expected } of [
  { title: 'two words give both first letters', name: 'Ada Lovelace', expected: 'AL' },
  { title: 'three words give only the first two letters', name: 'Ada King Lovelace', expected: 'AK' },
  { title: 'a first letter outside the basic plane stays whole', name: '\u{1F680} Launch', expected: '\u{1F680}L' },
  { title: 'one word gives one letter', name: 'Ada', expected: 'A' },
]) {
  test(`initials: ${title}`, () => {
    expect(initials(name)).toBe(expected);
  });
}

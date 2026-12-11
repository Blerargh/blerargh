/** The first letter of each of the first two words; `Array.from` keeps an emoji whole. */
export const initials = (name: string): string =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');

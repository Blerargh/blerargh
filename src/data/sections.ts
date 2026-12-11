import type { NumberedSection, Section } from './types';

const list: readonly Section[] = [];

// Owns the section ids and names shared by the navigation bar and the headings. The number is the position in this list.
export const sections: readonly NumberedSection[] = list.map((section, index) => ({
  ...section,
  number: index + 1,
}));

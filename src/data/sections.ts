import { findSection } from '../lib/sections';
import type { NumberedSection, Section } from './types';

const list = [
  { id: 'exp', label: 'Experience', title: 'Experience and education' },
  { id: 'proj', label: 'Projects', title: 'Projects' },
  { id: 'skills', label: 'Skills', title: 'Skills and awards' },
  { id: 'contact', label: 'Contact', title: 'Contact' },
] as const satisfies readonly Section[];

export type SectionId = (typeof list)[number]['id'];

// Owns the section ids and names shared by the navigation bar and the headings. The number is the position in this list.
export const sections: readonly NumberedSection[] = list.map((section, index) => ({
  ...section,
  number: index + 1,
}));

export function sectionById(id: SectionId): NumberedSection {
  return findSection(sections, id);
}

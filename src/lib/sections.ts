/** Returns the section with this id, or throws: an unknown id is a mistake in the data. */
export function findSection<T extends { readonly id: string }>(sections: readonly T[], id: string): T {
  const found = sections.find((section) => section.id === id);
  if (!found) throw new Error(`Unknown section: ${id}`);
  return found;
}

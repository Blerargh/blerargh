/** Serialises schema.org data for a JSON-LD script element; "<" is escaped so no string in the data can close it. */
export function toJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

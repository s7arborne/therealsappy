/** The part of a page address made from a title. Accents are dropped. */
export function slugify(text: string): string {
  return text.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
}

/** Adds a number when the address is already in use. */
export function freeSlug(base: string, taken: (string | null)[]): string {
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}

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

/** The address a post gets on its own: from its title, or its date when it has none. */
export function autoSlug(title: string, type: string, day: string): string {
  return slugify(title) || `${type === "journal" ? "journal" : "post"}-${day}`;
}

/** Whether an address was made by `autoSlug`, so a draft's can go on following its title. */
export function isAutoSlug(slug: string, title: string): boolean {
  const base = slugify(title);
  return base ? slug.startsWith(base) && /^(-\d+)?$/.test(slug.slice(base.length)) : /^(journal|post)-\d{4}-\d\d-\d\d(-\d+)?$/.test(slug);
}

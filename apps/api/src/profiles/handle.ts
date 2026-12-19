import { slugify } from '#/blog/slug.js';

/** Profile handle from a name ("Aysel Məmmədova" → "aysel-memmedova"), 3–30 characters. */
export function handleFromName(name: string): string {
  const base = slugify(name, 26).replace(/-post$/, '');
  return base.length >= 3 ? base : `member-${base || 'x'}`.slice(0, 26);
}

/** First free handle: base, base-2, base-3 … */
export function freeHandle(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base.slice(0, 26)}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

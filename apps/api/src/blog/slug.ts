/** Letters that NFD doesn't split into base + accent. */
const SPECIAL: Record<string, string> = { ə: 'e', ı: 'i', ß: 'ss', ø: 'o', đ: 'd', ł: 'l' };

/**
 * URL slug from a title: lowercase ASCII words joined by hyphens ("Salam, Dünya!" →
 * "salam-dunya"). Azerbaijani letters map to their closest ASCII ones.
 */
export function slugify(title: string, maxLength = 80): string {
  const ascii = title
    .toLowerCase()
    .replace(/[əıßøđł]/g, (char) => SPECIAL[char] ?? char)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  const slug = ascii
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
  return slug.length >= 3 ? slug : slug ? `${slug}-post` : 'post';
}

/** The first of `base`, `base-2`, `base-3`, … that is not in `taken`. */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

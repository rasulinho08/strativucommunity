import 'server-only';
import { SETTING_KEYS, SETTING_SCHEMAS, type SiteSettings } from '@strativu/shared';
import { publicApi } from '@/lib/api/public';

const defaults = Object.fromEntries(
  SETTING_KEYS.map((key) => [key, SETTING_SCHEMAS[key].parse({})]),
) as unknown as SiteSettings;

/** Admin-managed site settings (cached for a minute); defaults when the API is unreachable. */
export async function getSettings(): Promise<SiteSettings> {
  const fetched = await publicApi<Partial<SiteSettings>>('/settings', 60);
  // Fill groups an older API build doesn't know yet (e.g. right after a web-only deploy).
  return { ...defaults, ...(fetched ?? {}) } as SiteSettings;
}

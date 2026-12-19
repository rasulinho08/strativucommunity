import 'server-only';
import { SETTING_KEYS, SETTING_SCHEMAS, type SiteSettings } from '@strativu/shared';
import { publicApi } from '@/lib/api/public';

const defaults = Object.fromEntries(
  SETTING_KEYS.map((key) => [key, SETTING_SCHEMAS[key].parse({})]),
) as unknown as SiteSettings;

/** Admin-managed site settings (cached for a minute); defaults when the API is unreachable. */
export async function getSettings(): Promise<SiteSettings> {
  return (await publicApi<SiteSettings>('/settings', 60)) ?? defaults;
}

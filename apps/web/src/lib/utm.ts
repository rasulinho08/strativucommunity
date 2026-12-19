import { MEMBER_LIMITS } from '@strativu/shared';

export interface UtmParams {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

const STORAGE_KEY = 'strativu:utm';
const PARAMS = {
  utm_source: 'utmSource',
  utm_medium: 'utmMedium',
  utm_campaign: 'utmCampaign',
} as const;

export function parseUtm(search: string): UtmParams {
  const params = new URLSearchParams(search);
  const result: UtmParams = {};
  for (const [param, key] of Object.entries(PARAMS)) {
    const value = params.get(param)?.trim().slice(0, MEMBER_LIMITS.utmMax);
    if (value) result[key] = value;
  }
  return result;
}

/** Only the utm_* part of a query string, e.g. "utm_source=linkedin&utm_medium=social". */
function utmQuery(search: string): string {
  const params = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const param of Object.keys(PARAMS)) {
    const value = params.get(param);
    if (value) kept.set(param, value);
  }
  return kept.toString();
}

/**
 * Remember the landing page's UTM params for this browser session (first touch wins),
 * so they survive navigating from e.g. the home page to /join.
 */
export function rememberUtm(search: string): void {
  const query = utmQuery(search);
  if (!query) return;
  try {
    if (!sessionStorage.getItem(STORAGE_KEY)) sessionStorage.setItem(STORAGE_KEY, query);
  } catch {
    // Storage can be unavailable (private mode, blocked storage). UTM capture is best-effort.
  }
}

/** UTM params from the current URL, falling back to the ones remembered at landing. */
export function readUtm(search: string): UtmParams {
  const fromUrl = parseUtm(search);
  if (Object.keys(fromUrl).length > 0) return fromUrl;
  try {
    return parseUtm(sessionStorage.getItem(STORAGE_KEY) ?? '');
  } catch {
    return {};
  }
}

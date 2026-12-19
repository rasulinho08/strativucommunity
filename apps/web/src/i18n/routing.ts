import { DEFAULT_LANGUAGE, LANGUAGES } from '@strativu/shared';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: LANGUAGES,
  defaultLocale: DEFAULT_LANGUAGE,
  // Always prefix (/az/..., /en/...) so every URL is explicit and shareable.
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];

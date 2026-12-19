import type { FieldError } from 'react-hook-form';
import { CONTACT_EMAIL } from '@/config/channels';
import { ApiClientError } from '@/lib/api/client';

export type ValidationKey =
  | 'nameTooShort'
  | 'nameTooLong'
  | 'emailInvalid'
  | 'passwordRequired'
  | 'passwordTooShort'
  | 'passwordTooLong'
  | 'segmentRequired'
  | 'interestsTooMany'
  | 'languageRequired'
  | 'consentRequired'
  | 'generic';

/**
 * Translation key for a field's validation error (zod issue code in `error.type`).
 * `passwordMode`: "new" for passwords being created (length rules), "existing" for passwords
 * being entered (only "required").
 */
export function validationKey(
  field: string,
  error: FieldError | undefined,
  passwordMode: 'new' | 'existing' = 'new',
): ValidationKey {
  const type = error?.type;
  switch (field) {
    case 'name':
      return type === 'too_big' ? 'nameTooLong' : 'nameTooShort';
    case 'email':
      return 'emailInvalid';
    case 'password':
    case 'newPassword':
    case 'currentPassword':
      if (type === 'too_big') return 'passwordTooLong';
      return passwordMode === 'new' && field !== 'currentPassword'
        ? 'passwordTooShort'
        : 'passwordRequired';
    case 'segment':
      return 'segmentRequired';
    case 'interests':
      return 'interestsTooMany';
    case 'language':
      return 'languageRequired';
    case 'consent':
      return 'consentRequired';
    default:
      return 'generic';
  }
}

type ErrorsTranslator = (
  key: 'rateLimited' | 'network' | 'validation' | 'unauthenticated' | 'generic',
  values?: { email: string },
) => string;

/** Message for API failures every form handles the same way. */
export function commonApiErrorMessage(error: unknown, t: ErrorsTranslator): string {
  if (error instanceof ApiClientError) {
    switch (error.code) {
      case 'RATE_LIMITED':
        return t('rateLimited');
      case 'NETWORK_ERROR':
        return t('network');
      case 'VALIDATION_FAILED':
        return t('validation');
      case 'UNAUTHENTICATED':
        return t('unauthenticated');
    }
  }
  return t('generic', { email: CONTACT_EMAIL });
}

/** Move focus to an element on the next frame (after it has rendered). */
export function focusSoon(element: { current: HTMLElement | null }): void {
  requestAnimationFrame(() => element.current?.focus());
}

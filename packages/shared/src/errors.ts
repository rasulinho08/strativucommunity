/** Stable, machine-readable error codes. Clients map these to translated messages. */
export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'MEMBER_EMAIL_EXISTS',
  'INVALID_CREDENTIALS',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'LAST_ADMIN',
  'BLOG_SLUG_EXISTS',
  'BLOG_ALREADY_IMPORTED',
  'BLOG_IMPORT_FAILED',
  'NEWSLETTER_ALREADY_SUBSCRIBED',
  'NEWSLETTER_TOKEN_INVALID',
  'CAMPAIGN_NOT_EDITABLE',
  'MAIL_NOT_CONFIGURED',
  'HANDLE_TAKEN',
  'EVENT_CLOSED',
  'MENTOR_UNAVAILABLE',
  'MENTOR_APPLICATION_EXISTS',
  'FEEDBACK_EXISTS',
  'FEEDBACK_NOT_ALLOWED',
  'MENTORSHIP_ACTION_INVALID',
  'SLUG_TAKEN',
  'CATEGORY_IN_USE',
  'PROGRAM_CLOSED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'NOT_FOUND',
  'RATE_LIMITED',
  'BAD_REQUEST',
  'INTERNAL_ERROR',
  'SERVICE_UNAVAILABLE',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiFieldError {
  /** Dot-separated path to the field, e.g. "email" or "interests.0". */
  path: string;
  message: string;
  /** zod issue code, e.g. "too_small", "invalid_format". */
  code: string;
}

/** Shape of every error body returned by the API. */
export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    statusCode: number;
    fieldErrors?: ApiFieldError[];
  };
  requestId?: string;
  timestamp: string;
  path: string;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
  );
}

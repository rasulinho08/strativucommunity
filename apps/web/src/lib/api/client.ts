import { isApiErrorResponse, type ApiErrorCode, type ApiFieldError } from '@strativu/shared';
import { API_PATH } from '@/lib/env';

/** Error thrown by the API client. `code` maps to a translated message in the UI. */
export class ApiClientError extends Error {
  constructor(
    readonly code: ApiErrorCode | 'NETWORK_ERROR',
    message: string,
    readonly status: number | null,
    readonly fieldErrors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface RequestOptions<TBody> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: TBody;
  signal?: AbortSignal;
  /** Extra headers (the server-side client uses this to forward the session cookie). */
  headers?: Record<string, string>;
}

/**
 * Thin fetch wrapper: JSON in/out, shared error shape, network failures normalised.
 * `baseUrl` defaults to this site's /api/v1 proxy (browser); the server passes the API URL.
 */
export async function apiRequest<TResponse, TBody = undefined>(
  path: `/${string}`,
  { method = 'GET', body, signal, headers }: RequestOptions<TBody> = {},
  baseUrl: string = API_PATH,
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiClientError('NETWORK_ERROR', 'Could not reach the server.', null);
  }

  if (response.status === 204) return undefined as TResponse;
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (isApiErrorResponse(payload)) {
      throw new ApiClientError(
        payload.error.code,
        payload.error.message,
        response.status,
        payload.error.fieldErrors,
      );
    }
    throw new ApiClientError(
      response.status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST',
      `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  return payload as TResponse;
}

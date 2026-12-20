import {
  isApiErrorResponse,
  type AdminSpotlightItem,
  type MediaAsset,
  type SpotlightInput,
} from '@strativu/shared';
import { API_PATH } from '@/lib/env';
import { ApiClientError, apiRequest } from './client';

export const adminListSpotlight = () => apiRequest<AdminSpotlightItem[]>('/admin/spotlight');

export const adminCreateSpotlight = (body: SpotlightInput) =>
  apiRequest<AdminSpotlightItem, SpotlightInput>('/admin/spotlight', { method: 'POST', body });

export const adminUpdateSpotlight = (id: string, body: SpotlightInput) =>
  apiRequest<AdminSpotlightItem, SpotlightInput>(`/admin/spotlight/${id}`, { method: 'PUT', body });

export const adminDeleteSpotlight = (id: string) =>
  apiRequest<void>(`/admin/spotlight/${id}`, { method: 'DELETE' });

/** Sends the file as the raw request body (the API sniffs and checks it). */
export async function adminUploadMedia(file: File): Promise<MediaAsset> {
  let response: Response;
  try {
    response = await fetch(`${API_PATH}/admin/media`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': file.type || 'image/jpeg' },
      body: file,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiClientError('NETWORK_ERROR', 'Could not reach the server.', null);
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (isApiErrorResponse(payload))
      throw new ApiClientError(payload.error.code, payload.error.message, response.status);
    throw new ApiClientError('INTERNAL_ERROR', 'Upload failed.', response.status);
  }
  return payload as MediaAsset;
}

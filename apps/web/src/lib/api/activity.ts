import { apiRequest } from './client';

export const adminRevokeSession = (id: string) =>
  apiRequest<void>(`/admin/activity/sessions/${id}`, { method: 'DELETE' });

export const adminRevokeAllSessions = (memberId: string) =>
  apiRequest<{ revoked: number }>(`/admin/activity/members/${memberId}/sessions`, {
    method: 'DELETE',
  });

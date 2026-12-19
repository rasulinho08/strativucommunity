import type {
  AdminMember,
  AdminUpdateMemberInput,
  ChangePasswordInput,
  DeleteAccountInput,
  LoginInput,
  SessionUser,
  SignupInput,
  UpdateProfileInput,
} from '@strativu/shared';
import { apiRequest } from './client';

// Browser-side calls (through this site's /api/v1 proxy, with the session cookie).

export const signup = (input: SignupInput) =>
  apiRequest<SessionUser, SignupInput>('/auth/signup', { method: 'POST', body: input });

export const login = (input: LoginInput) =>
  apiRequest<SessionUser, LoginInput>('/auth/login', { method: 'POST', body: input });

export const logout = () => apiRequest<void>('/auth/logout', { method: 'POST' });

export const fetchMe = (signal?: AbortSignal) => apiRequest<SessionUser>('/auth/me', { signal });

export const updateProfile = (input: UpdateProfileInput) =>
  apiRequest<SessionUser, UpdateProfileInput>('/account', { method: 'PATCH', body: input });

export const changePassword = (input: ChangePasswordInput) =>
  apiRequest<void, ChangePasswordInput>('/account/password', { method: 'POST', body: input });

export const deleteAccount = (input: DeleteAccountInput) =>
  apiRequest<void, DeleteAccountInput>('/account', { method: 'DELETE', body: input });

export const adminUpdateMember = (id: string, input: AdminUpdateMemberInput) =>
  apiRequest<AdminMember, AdminUpdateMemberInput>(`/admin/members/${id}`, {
    method: 'PATCH',
    body: input,
  });

export const adminDeleteMember = (id: string) =>
  apiRequest<void>(`/admin/members/${id}`, { method: 'DELETE' });

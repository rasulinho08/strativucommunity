import type {
  CampaignInput,
  CampaignUpdate,
  NewsletterCampaign,
  NewsletterSubscribeInput,
} from '@strativu/shared';
import { apiRequest } from './client';

export const subscribeNewsletter = (input: NewsletterSubscribeInput) =>
  apiRequest<{ status: 'pending' }, NewsletterSubscribeInput>('/newsletter/subscribe', {
    method: 'POST',
    body: input,
  });

export const confirmNewsletter = (token: string) =>
  apiRequest<{ email: string }, { token: string }>('/newsletter/confirm', {
    method: 'POST',
    body: { token },
  });

export const unsubscribeNewsletter = (token: string) =>
  apiRequest<{ email: string }, { token: string }>('/newsletter/unsubscribe', {
    method: 'POST',
    body: { token },
  });

// Admin

export const adminDeleteSubscriber = (id: string) =>
  apiRequest<void>(`/admin/newsletter/subscribers/${id}`, { method: 'DELETE' });

export const adminCreateCampaign = (input: CampaignInput) =>
  apiRequest<NewsletterCampaign, CampaignInput>('/admin/newsletter/campaigns', {
    method: 'POST',
    body: input,
  });

export const adminUpdateCampaign = (id: string, input: CampaignUpdate) =>
  apiRequest<NewsletterCampaign, CampaignUpdate>(`/admin/newsletter/campaigns/${id}`, {
    method: 'PATCH',
    body: input,
  });

export const adminDeleteCampaign = (id: string) =>
  apiRequest<void>(`/admin/newsletter/campaigns/${id}`, { method: 'DELETE' });

export const adminTestCampaign = (id: string, email: string) =>
  apiRequest<void, { email: string }>(`/admin/newsletter/campaigns/${id}/test`, {
    method: 'POST',
    body: { email },
  });

export const adminSendCampaign = (id: string) =>
  apiRequest<NewsletterCampaign>(`/admin/newsletter/campaigns/${id}/send`, { method: 'POST' });

export const adminFetchCampaign = (id: string) =>
  apiRequest<NewsletterCampaign>(`/admin/newsletter/campaigns/${id}`);

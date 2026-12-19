import type {
  AdminBlogPost,
  AdminBlogPostInput,
  AdminBlogPostUpdate,
  BlogImportResult,
  ImportLinkInput,
  ImportMediumInput,
} from '@strativu/shared';
import { apiRequest } from './client';

// Browser-side calls for the admin blog editor (through this site's /api/v1 proxy).

export const adminCreateBlogPost = (input: AdminBlogPostInput) =>
  apiRequest<AdminBlogPost, AdminBlogPostInput>('/admin/blog/posts', {
    method: 'POST',
    body: input,
  });

export const adminUpdateBlogPost = (id: string, input: AdminBlogPostUpdate) =>
  apiRequest<AdminBlogPost, AdminBlogPostUpdate>(`/admin/blog/posts/${id}`, {
    method: 'PATCH',
    body: input,
  });

export const adminDeleteBlogPost = (id: string) =>
  apiRequest<void>(`/admin/blog/posts/${id}`, { method: 'DELETE' });

export const adminImportMedium = (input: ImportMediumInput) =>
  apiRequest<BlogImportResult, ImportMediumInput>('/admin/blog/import/medium', {
    method: 'POST',
    body: input,
  });

export const adminImportLink = (input: ImportLinkInput) =>
  apiRequest<AdminBlogPost, ImportLinkInput>('/admin/blog/import/link', {
    method: 'POST',
    body: input,
  });

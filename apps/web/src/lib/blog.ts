import 'server-only';
import type { BlogList, BlogPost } from '@strativu/shared';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';

/**
 * Published posts for the public blog. If the API can't be reached (for example while it is
 * not deployed yet) the blog shows an empty state instead of an error page.
 */
export async function fetchBlogList(page: number): Promise<BlogList | null> {
  try {
    return await serverApi<BlogList>(`/blog/posts?page=${page}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status !== 404) return null;
    throw error;
  }
}

/** One published post; null when it doesn't exist. Other failures propagate to the error page. */
export async function fetchBlogPost(slug: string): Promise<BlogPost | null> {
  try {
    return await serverApi<BlogPost>(`/blog/posts/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

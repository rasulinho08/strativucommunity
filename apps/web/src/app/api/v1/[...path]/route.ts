import { type NextRequest } from 'next/server';
import { MAX_MEDIA_BYTES } from '@strativu/shared';
import { clientHeaders } from '@/lib/api/forwarding';
import { apiBaseUrl } from '@/lib/server-env';

/**
 * Same-origin proxy: the browser calls /api/v1/... here and this forwards to the NestJS API,
 * so the session cookie stays first-party. Unlike a plain rewrite it also sends the visitor's
 * real IP and country, signed with PROXY_SECRET, so the API's rate limits, activity log and
 * analytics see the visitor, not this server.
 */
export const dynamic = 'force-dynamic';
/** A sleeping free-plan API (Render) can take ~50 s to wake up. */
export const maxDuration = 60;

const FORWARD_REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'content-type',
  'cookie',
  'dnt',
  'origin',
  'referer',
  'sec-gpc',
  'user-agent',
];
/** Hop-by-hop or recomputed headers that must not be copied from the API response. */
const DROP_RESPONSE_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'transfer-encoding',
]);
const MAX_BODY_BYTES = 1_000_000;
/** Admin image uploads are raw bytes; the API checks the exact limit and the admin session. */
const MAX_UPLOAD_BYTES = MAX_MEDIA_BYTES + 1024;

async function proxy(request: NextRequest, path: string[]): Promise<Response> {
  const target = new URL(`${apiBaseUrl}/${path.map(encodeURIComponent).join('/')}`);
  target.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  for (const [name, value] of Object.entries(clientHeaders(request.headers))) {
    headers.set(name, value);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer();
    const limit = path.join('/') === 'admin/media' ? MAX_UPLOAD_BYTES : MAX_BODY_BYTES;
    if (body.byteLength > limit) {
      return Response.json(
        {
          error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large.', statusCode: 413 },
        },
        { status: 413 },
      );
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(58_000),
    });
  } catch {
    return Response.json(
      {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'The API is not reachable right now.',
          statusCode: 503,
        },
        timestamp: new Date().toISOString(),
        path: request.nextUrl.pathname,
      },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, name) => {
    if (!DROP_RESPONSE_HEADERS.has(name) && name !== 'set-cookie') responseHeaders.set(name, value);
  });
  for (const cookie of upstream.headers.getSetCookie())
    responseHeaders.append('set-cookie', cookie);

  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type Context = { params: Promise<{ path: string[] }> };

const handler = async (request: NextRequest, context: Context) =>
  proxy(request, (await context.params).path);

export {
  handler as DELETE,
  handler as GET,
  handler as HEAD,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};

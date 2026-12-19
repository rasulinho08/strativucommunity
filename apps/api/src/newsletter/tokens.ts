import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** One-time confirmation token (sent by email) and its SHA-256 (stored). */
export function newConfirmToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: sha256(token) };
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function signature(secret: string, id: string): string {
  return createHmac('sha256', secret).update(`unsubscribe:${id}`).digest('hex').slice(0, 32);
}

/**
 * Permanent unsubscribe token: subscriber id (hex, no dashes) + 128-bit HMAC. Needs no
 * storage, can't be guessed, and keeps working in old emails.
 */
export function unsubscribeToken(secret: string, id: string): string {
  return `${id.replace(/-/g, '')}${signature(secret, id)}`;
}

/** The subscriber id inside a valid unsubscribe token, or null. */
export function readUnsubscribeToken(secret: string, token: string): string | null {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const hex = token.slice(0, 32);
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  const expected = Buffer.from(signature(secret, id));
  const given = Buffer.from(token.slice(32));
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

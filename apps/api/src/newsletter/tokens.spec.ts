import { describe, expect, it } from 'vitest';
import { newConfirmToken, readUnsubscribeToken, sha256, unsubscribeToken } from './tokens.js';

const SECRET = 's'.repeat(40);
const ID = '3f6c1f7e-5a3b-4f0e-9b7a-2c1d0e9f8a7b';

describe('unsubscribe tokens', () => {
  it('round-trips the subscriber id', () => {
    const token = unsubscribeToken(SECRET, ID);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(readUnsubscribeToken(SECRET, token)).toBe(ID);
  });

  it('rejects tampered tokens, other secrets and junk', () => {
    const token = unsubscribeToken(SECRET, ID);
    const tampered = `${token.slice(0, 63)}${token.endsWith('0') ? '1' : '0'}`;
    expect(readUnsubscribeToken(SECRET, tampered)).toBeNull();
    expect(readUnsubscribeToken('t'.repeat(40), token)).toBeNull();
    expect(readUnsubscribeToken(SECRET, 'abc')).toBeNull();
  });
});

describe('confirm tokens', () => {
  it('stores only a hash of the token', () => {
    const { token, hash } = newConfirmToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(hash).toBe(sha256(token));
    expect(hash).not.toContain(token);
  });
});

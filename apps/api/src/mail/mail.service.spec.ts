import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '#/config/app-config.service.js';
import { MailService, parseAddress } from './mail.service.js';

function service(env: Record<string, unknown>) {
  const defaults = {
    MAIL_FROM: 'Strativu Community <community@strativu.com>',
    MAIL_REPLY_TO: 'contact@strativu.com',
    SMTP_HOST: '',
    MAIL_API_KEY: 'key-123',
  };
  return new MailService({
    get: (k: string) => ({ ...defaults, ...env })[k],
  } as unknown as AppConfigService);
}
const mail = {
  to: 'a@example.com',
  subject: 'Hi',
  html: '<p>Hi</p>',
  text: 'Hi',
  headers: { 'List-Unsubscribe': '<https://x>' },
};

describe('MailService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is off without a provider or SMTP host, and SMTP when only SMTP_HOST is set', () => {
    expect(service({}).configured).toBe(false);
    expect(service({ SMTP_HOST: 'smtp.zoho.com' }).provider).toBe('smtp');
  });

  it('sends through the Resend API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await service({ MAIL_PROVIDER: 'resend' }).send(mail);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.headers.Authorization).toBe('Bearer key-123');
    expect(JSON.parse(init.body)).toMatchObject({
      to: ['a@example.com'],
      from: 'Strativu Community <community@strativu.com>',
      reply_to: 'contact@strativu.com',
      headers: mail.headers,
    });
  });

  it('sends through the Brevo API and reports API errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 201 }))
      .mockResolvedValueOnce(new Response('bad key', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    const brevo = service({ MAIL_PROVIDER: 'brevo' });
    await brevo.send(mail);
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toMatchObject({
      sender: { name: 'Strativu Community', email: 'community@strativu.com' },
      to: [{ email: 'a@example.com' }],
    });
    await expect(brevo.send(mail)).rejects.toThrow(/401/);
    expect(await brevo.trySend(mail)).toBe(false);
  });

  it('parses addresses with and without a name', () => {
    expect(parseAddress('Strativu <c@s.com>')).toEqual({ name: 'Strativu', email: 'c@s.com' });
    expect(parseAddress('c@s.com')).toEqual({ email: 'c@s.com' });
  });
});

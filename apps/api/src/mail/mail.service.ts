import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { AppConfigService } from '#/config/app-config.service.js';

export interface OutgoingMail {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

type Provider = 'none' | 'smtp' | 'resend' | 'brevo';

/** "Name <email@x>" → { name, email }. */
export function parseAddress(value: string): { name?: string; email: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value);
  return match ? { name: match[1] || undefined, email: match[2]!.trim() } : { email: value.trim() };
}

/**
 * Sends email over SMTP (Zoho by default) or an HTTPS API (Resend, Brevo). The API transports
 * work where SMTP ports are blocked, e.g. Render's free plan.
 */
@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: AppConfigService) {}

  get provider(): Provider {
    const explicit = this.config.get('MAIL_PROVIDER');
    if (explicit) return explicit;
    return this.config.get('SMTP_HOST') ? 'smtp' : 'none';
  }

  get configured(): boolean {
    return this.provider !== 'none';
  }

  get from(): string | null {
    return this.configured ? this.config.get('MAIL_FROM') : null;
  }

  private transport(): Transporter {
    this.transporter ??= nodemailer.createTransport({
      host: this.config.get('SMTP_HOST'),
      port: this.config.get('SMTP_PORT'),
      secure: this.config.get('SMTP_SECURE'),
      auth: { user: this.config.get('SMTP_USER'), pass: this.config.get('SMTP_PASSWORD') },
      pool: true,
      maxConnections: 2,
      connectionTimeout: 15_000,
      socketTimeout: 30_000,
    });
    return this.transporter;
  }

  /** Throws when sending fails or mail is not configured. */
  async send(mail: OutgoingMail): Promise<void> {
    const from = this.config.get('MAIL_FROM');
    const replyTo = this.config.get('MAIL_REPLY_TO') || undefined;
    switch (this.provider) {
      case 'none':
        throw new Error('Mail is not configured (MAIL_PROVIDER / SMTP_HOST).');
      case 'smtp':
        await this.transport().sendMail({ from, replyTo, ...mail });
        return;
      case 'resend':
        await this.post(
          'https://api.resend.com/emails',
          {
            Authorization: `Bearer ${this.config.get('MAIL_API_KEY')}`,
          },
          {
            from,
            to: [mail.to],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
            ...(replyTo ? { reply_to: replyTo } : {}),
            ...(mail.headers && Object.keys(mail.headers).length ? { headers: mail.headers } : {}),
          },
        );
        return;
      case 'brevo': {
        const sender = parseAddress(from);
        await this.post(
          'https://api.brevo.com/v3/smtp/email',
          {
            'api-key': this.config.get('MAIL_API_KEY'),
          },
          {
            sender,
            to: [{ email: mail.to }],
            subject: mail.subject,
            htmlContent: mail.html,
            textContent: mail.text,
            ...(replyTo ? { replyTo: parseAddress(replyTo) } : {}),
            ...(mail.headers && Object.keys(mail.headers).length ? { headers: mail.headers } : {}),
          },
        );
        return;
      }
    }
  }

  private async post(url: string, headers: Record<string, string>, body: unknown): Promise<void> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => '')).slice(0, 300);
      throw new Error(`${new URL(url).host} answered ${response.status}: ${detail}`);
    }
  }

  /** Like send, but never throws: returns false and logs on failure. */
  async trySend(mail: OutgoingMail): Promise<boolean> {
    try {
      await this.send(mail);
      return true;
    } catch (error) {
      this.logger.warn(`Mail to ${mail.to.replace(/^(.).*@/, '$1***@')} failed: ${String(error)}`);
      return false;
    }
  }

  onModuleDestroy(): void {
    this.transporter?.close();
  }
}

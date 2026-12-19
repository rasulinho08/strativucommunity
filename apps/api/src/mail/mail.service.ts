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

/** SMTP sending (Zoho by default). Disabled when SMTP_HOST is empty. */
@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: AppConfigService) {}

  get configured(): boolean {
    return this.config.get('SMTP_HOST') !== '';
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
    if (!this.configured) throw new Error('Mail is not configured (SMTP_HOST is empty).');
    await this.transport().sendMail({
      from: this.config.get('MAIL_FROM'),
      replyTo: this.config.get('MAIL_REPLY_TO') || undefined,
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: mail.headers,
    });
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

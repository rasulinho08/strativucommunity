import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { AppConfigService } from '#/config/app-config.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const EVERY_MS = 6 * 60 * 60 * 1000;
/** Pending newsletter sign-ups that were never confirmed are dropped after this. */
const PENDING_SUBSCRIBER_DAYS = 30;

/**
 * Deletes data we no longer need (data minimisation, see the privacy policy): old page views,
 * old account events and audit entries, expired sessions and unconfirmed newsletter sign-ups.
 * Runs shortly after start and then every 6 hours.
 */
@Injectable()
export class RetentionService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(RetentionService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get('NODE_ENV') === 'test') return;
    const start = setTimeout(() => void this.run(), 60_000);
    start.unref();
    this.timer = setInterval(() => void this.run(), EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async run(now = Date.now()): Promise<Record<string, number>> {
    const before = (days: number) => new Date(now - days * DAY_MS);
    try {
      const [pageViews, authEvents, auditLogs, sessions, pending, trackEvents] = await Promise.all([
        this.prisma.pageView.deleteMany({
          where: { createdAt: { lt: before(this.config.get('PAGE_VIEW_RETENTION_DAYS')) } },
        }),
        this.prisma.authEvent.deleteMany({
          where: { createdAt: { lt: before(this.config.get('AUTH_EVENT_RETENTION_DAYS')) } },
        }),
        this.prisma.adminAuditLog.deleteMany({
          where: { createdAt: { lt: before(this.config.get('AUDIT_LOG_RETENTION_DAYS')) } },
        }),
        this.prisma.session.deleteMany({ where: { expiresAt: { lt: new Date(now) } } }),
        this.prisma.newsletterSubscriber.deleteMany({
          where: { status: 'pending', createdAt: { lt: before(PENDING_SUBSCRIBER_DAYS) } },
        }),
        this.prisma.trackEvent.deleteMany({
          where: { createdAt: { lt: before(this.config.get('PAGE_VIEW_RETENTION_DAYS')) } },
        }),
      ]);
      const result = {
        pageViews: pageViews.count,
        authEvents: authEvents.count,
        auditLogs: auditLogs.count,
        sessions: sessions.count,
        pendingSubscribers: pending.count,
        trackEvents: trackEvents.count,
      };
      if (Object.values(result).some(Boolean))
        this.logger.log(`Retention: ${JSON.stringify(result)}`);
      return result;
    } catch (error) {
      this.logger.warn(`Retention run failed: ${String(error)}`);
      return {};
    }
  }
}

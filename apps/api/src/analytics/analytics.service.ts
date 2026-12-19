import { Injectable } from '@nestjs/common';
import {
  ONLINE_WINDOW_MINUTES,
  type AnalyticsOverview,
  type AnalyticsRange,
  type CountRow,
  type LiveActivity,
  type TimePoint,
  type collectPageViewSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import type { ClientContext } from '#/common/client-context.js';
import { parseUserAgent } from '#/common/user-agent.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Prisma } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { normalisePath, referrerHost, visitorHash } from './visitor-hash.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const RANGE_MS: Record<AnalyticsRange, number> = {
  '24h': DAY_MS,
  '7d': 7 * DAY_MS,
  '30d': 30 * DAY_MS,
  '90d': 90 * DAY_MS,
  '365d': 365 * DAY_MS,
};

/** Start of the bucket a date falls in (hour for 24h, UTC day otherwise). */
function bucketStart(date: Date, hourly: boolean): number {
  const t = date.getTime();
  return hourly ? t - (t % HOUR_MS) : t - (t % DAY_MS);
}

type Collected = z.output<typeof collectPageViewSchema>;

@Injectable()
export class AnalyticsService {
  private readonly ownHosts: string[];

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {
    this.ownHosts = [
      new URL(config.get('PUBLIC_SITE_URL')).hostname.replace(/^www\./, ''),
      ...config.get('CORS_ORIGINS').map((origin) => new URL(origin).hostname),
    ];
  }

  /**
   * Store one page view. Bots, and visitors who ask not to be tracked (Do Not Track / Global
   * Privacy Control), are skipped.
   */
  async collect(input: Collected, client: ClientContext, privacySignal: boolean): Promise<void> {
    if (privacySignal || !client.ip || !client.userAgent) return;
    const ua = parseUserAgent(client.userAgent, input.screenWidth);
    if (ua.device === 'bot') return;

    const now = new Date();
    await this.prisma.pageView.create({
      data: {
        createdAt: now,
        path: normalisePath(input.path),
        referrerHost: referrerHost(input.referrer, this.ownHosts),
        utmSource: input.utmSource?.toLowerCase() || null,
        utmMedium: input.utmMedium?.toLowerCase() || null,
        utmCampaign: input.utmCampaign?.toLowerCase() || null,
        visitorHash: visitorHash(this.config.get('APP_SECRET'), now, client.ip, client.userAgent),
        device: ua.device,
        browser: ua.browser,
        os: ua.os,
        country: client.country,
        language: input.language?.slice(0, 10) || null,
      },
    });
  }

  async overview(range: AnalyticsRange): Promise<AnalyticsOverview> {
    const now = Date.now();
    const span = RANGE_MS[range];
    const from = new Date(now - span);
    const prevFrom = new Date(now - 2 * span);
    const onlineFrom = new Date(now - ONLINE_WINDOW_MINUTES * 60_000);
    const inRange: Prisma.PageViewWhereInput = { createdAt: { gte: from } };

    const [
      views,
      visitorGroups,
      prevViews,
      prevVisitorGroups,
      signups,
      prevSignups,
      logins,
      failedLogins,
      newsletterSubscribers,
      online,
      membersOnline,
      activeDay,
      activeWeek,
      activeMonth,
      seriesRows,
      signupRows,
    ] = await Promise.all([
      this.prisma.pageView.count({ where: inRange }),
      this.prisma.pageView.groupBy({ by: ['visitorHash'], where: inRange }),
      this.prisma.pageView.count({ where: { createdAt: { gte: prevFrom, lt: from } } }),
      this.prisma.pageView.groupBy({
        by: ['visitorHash'],
        where: { createdAt: { gte: prevFrom, lt: from } },
      }),
      this.prisma.member.count({ where: { createdAt: { gte: from } } }),
      this.prisma.member.count({ where: { createdAt: { gte: prevFrom, lt: from } } }),
      this.prisma.authEvent.count({ where: { type: 'login_success', createdAt: { gte: from } } }),
      this.prisma.authEvent.count({ where: { type: 'login_failed', createdAt: { gte: from } } }),
      this.prisma.newsletterSubscriber.count({ where: { status: 'confirmed' } }),
      this.prisma.pageView.groupBy({
        by: ['visitorHash'],
        where: { createdAt: { gte: onlineFrom } },
      }),
      this.distinctMembersSince(onlineFrom),
      this.distinctMembersSince(new Date(now - DAY_MS)),
      this.distinctMembersSince(new Date(now - 7 * DAY_MS)),
      this.distinctMembersSince(new Date(now - 30 * DAY_MS)),
      this.prisma.pageView.findMany({
        where: inRange,
        select: { createdAt: true, visitorHash: true },
      }),
      this.prisma.member.findMany({
        where: { createdAt: { gte: from } },
        select: { createdAt: true },
      }),
    ]);

    const top = (field: TopField, where: Prisma.PageViewWhereInput = inRange) =>
      this.top(field, where);
    const [
      topPages,
      referrers,
      utmSources,
      utmCampaigns,
      devices,
      browsers,
      os,
      countries,
      languages,
    ] = await Promise.all([
      top('path'),
      top('referrerHost'),
      top('utmSource'),
      top('utmCampaign'),
      top('device'),
      top('browser'),
      top('os'),
      top('country'),
      top('language'),
    ]);

    return {
      range,
      generatedAt: new Date(now).toISOString(),
      visitorsOnline: online.length,
      membersOnline,
      totals: {
        views,
        visitors: visitorGroups.length,
        signups,
        logins,
        failedLogins,
        newsletterSubscribers,
      },
      previous: { views: prevViews, visitors: prevVisitorGroups.length, signups: prevSignups },
      activeMembers: { day: activeDay, week: activeWeek, month: activeMonth },
      series: this.series(range, from, now, seriesRows, signupRows),
      topPages,
      referrers,
      utmSources,
      utmCampaigns,
      devices,
      browsers,
      os,
      countries,
      languages,
    };
  }

  async live(): Promise<LiveActivity> {
    const now = Date.now();
    const onlineFrom = new Date(now - ONLINE_WINDOW_MINUTES * 60_000);
    const [online, recent, sessions] = await Promise.all([
      this.prisma.pageView.groupBy({
        by: ['visitorHash'],
        where: { createdAt: { gte: onlineFrom } },
      }),
      this.prisma.pageView.findMany({
        where: { createdAt: { gte: new Date(now - 30 * 60_000) } },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: { path: true, createdAt: true, device: true, country: true, referrerHost: true },
      }),
      this.prisma.session.findMany({
        where: { lastUsedAt: { gte: onlineFrom }, expiresAt: { gt: new Date(now) } },
        orderBy: { lastUsedAt: 'desc' },
        include: { member: { select: { id: true, name: true } } },
        take: 100,
      }),
    ]);

    // One row per member (they may be signed in on several devices).
    const seen = new Set<string>();
    const onlineMembers = sessions.flatMap((session) => {
      if (seen.has(session.memberId)) return [];
      seen.add(session.memberId);
      return [
        {
          id: session.member.id,
          name: session.member.name,
          lastUsedAt: session.lastUsedAt.toISOString(),
          device: parseUserAgent(session.userAgent ?? undefined).device,
        },
      ];
    });

    return {
      generatedAt: new Date(now).toISOString(),
      visitorsOnline: online.length,
      membersOnline: onlineMembers.length,
      recentViews: recent.map((view) => ({ ...view, createdAt: view.createdAt.toISOString() })),
      onlineMembers,
    };
  }

  private async distinctMembersSince(since: Date): Promise<number> {
    const rows = await this.prisma.session.groupBy({
      by: ['memberId'],
      where: { lastUsedAt: { gte: since } },
    });
    return rows.length;
  }

  private async top(
    field: TopField,
    where: Prisma.PageViewWhereInput,
    take = 10,
  ): Promise<CountRow[]> {
    const rows = await this.prisma.pageView.groupBy({
      by: [field],
      // path and device are required columns; the rest are optional and skipped when empty.
      where: field === 'path' || field === 'device' ? where : { ...where, [field]: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { [field]: 'desc' } },
      take,
    });
    return rows.map((row) => ({
      key: String((row as Record<string, unknown>)[field]),
      count: row._count._all,
    }));
  }

  private series(
    range: AnalyticsRange,
    from: Date,
    now: number,
    views: { createdAt: Date; visitorHash: string }[],
    signups: { createdAt: Date }[],
  ): TimePoint[] {
    const hourly = range === '24h';
    const step = hourly ? HOUR_MS : DAY_MS;
    const buckets = new Map<number, { views: number; visitors: Set<string>; signups: number }>();
    for (let t = bucketStart(from, hourly); t <= now; t += step) {
      buckets.set(t, { views: 0, visitors: new Set(), signups: 0 });
    }
    for (const view of views) {
      const bucket = buckets.get(bucketStart(view.createdAt, hourly));
      if (!bucket) continue;
      bucket.views += 1;
      bucket.visitors.add(view.visitorHash);
    }
    for (const signup of signups) {
      const bucket = buckets.get(bucketStart(signup.createdAt, hourly));
      if (bucket) bucket.signups += 1;
    }
    return [...buckets].map(([t, bucket]) => ({
      t: new Date(t).toISOString(),
      views: bucket.views,
      visitors: bucket.visitors.size,
      signups: bucket.signups,
    }));
  }
}

type TopField =
  | 'path'
  | 'referrerHost'
  | 'utmSource'
  | 'utmCampaign'
  | 'device'
  | 'browser'
  | 'os'
  | 'country'
  | 'language';

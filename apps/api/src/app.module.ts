import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ActivityModule } from './activity/activity.module.js';
import { AccountModule } from './account/account.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BlogModule } from './blog/blog.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { OriginGuard } from './common/origin.guard.js';
import { AppThrottlerGuard } from './common/throttler.guard.js';
import { throttlerOptions } from './common/throttle.js';
import { ZodValidationPipe } from './common/zod-validation.pipe.js';
import { AppConfigService } from './config/app-config.service.js';
import { ConfigModule } from './config/config.module.js';
import { HealthModule } from './health/health.module.js';
import { CommunityModule } from './community/community.module.js';
import { EventsModule } from './events/events.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { GamificationModule } from './gamification/gamification.module.js';
import { MentorsModule } from './mentors/mentors.module.js';
import { ProgramModule } from './program/program.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { SpotlightModule } from './spotlight/spotlight.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { MailModule } from './mail/mail.module.js';
import { MaintenanceModule } from './maintenance/maintenance.module.js';
import { MembersModule } from './members/members.module.js';
import { NewsletterModule } from './newsletter/newsletter.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

/**
 * Root module. Each feature (auth, account, admin, blog, analytics, newsletter, activity, health; later events, posts, mentors)
 * lives in its own folder with a module/controller/service and is imported here.
 */
@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: throttlerOptions,
    }),
    HealthModule,
    ActivityModule,
    MembersModule,
    AuthModule,
    AccountModule,
    AdminModule,
    BlogModule,
    AnalyticsModule,
    MailModule,
    NewsletterModule,
    MaintenanceModule,
    GamificationModule,
    ProfilesModule,
    MentorsModule,
    SettingsModule,
    SpotlightModule,
    ProgramModule,
    EventsModule,
    FeedbackModule,
    CommunityModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Order matters: reject foreign origins before counting against rate limits.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
})
export class AppModule {}

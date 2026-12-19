import { Module } from '@nestjs/common';
import { EventsModule } from '#/events/events.module.js';
import { FeedbackModule } from '#/feedback/feedback.module.js';
import { MentorsModule } from '#/mentors/mentors.module.js';
import { ProfilesModule } from '#/profiles/profiles.module.js';
import { CommunityController } from './community.controller.js';
import { CommunityService } from './community.service.js';

@Module({
  imports: [ProfilesModule, MentorsModule, EventsModule, FeedbackModule],
  controllers: [CommunityController],
  providers: [CommunityService],
})
export class CommunityModule {}

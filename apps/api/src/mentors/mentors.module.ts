import { Module } from '@nestjs/common';
import { ProfilesModule } from '#/profiles/profiles.module.js';
import { MentorsController } from './mentors.controller.js';
import { MentorsService } from './mentors.service.js';

@Module({
  imports: [ProfilesModule],
  controllers: [MentorsController],
  providers: [MentorsService],
  exports: [MentorsService],
})
export class MentorsModule {}

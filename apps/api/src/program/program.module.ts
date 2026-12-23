import { Module } from '@nestjs/common';
import { AuthModule } from '#/auth/auth.module.js';
import { ProfilesModule } from '#/profiles/profiles.module.js';
import { ApplicationsService } from './applications.service.js';
import { ProgramController } from './program.controller.js';
import { ProgramService } from './program.service.js';

@Module({
  imports: [AuthModule, ProfilesModule],
  controllers: [ProgramController],
  providers: [ProgramService, ApplicationsService],
})
export class ProgramModule {}

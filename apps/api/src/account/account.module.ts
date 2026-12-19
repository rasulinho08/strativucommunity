import { Module } from '@nestjs/common';
import { MembersModule } from '#/members/members.module.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
  imports: [MembersModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}

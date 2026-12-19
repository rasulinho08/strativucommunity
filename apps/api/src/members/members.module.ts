import { Module } from '@nestjs/common';
import { MembersService } from './members.service.js';

/** Member data access, shared by the auth, account and admin features. */
@Module({
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}

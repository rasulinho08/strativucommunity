import { Module } from '@nestjs/common';
import { SpotlightController } from './spotlight.controller.js';
import { SpotlightService } from './spotlight.service.js';

@Module({
  controllers: [SpotlightController],
  providers: [SpotlightService],
})
export class SpotlightModule {}

import { Global, Module } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { SettingsController } from './settings.controller.js';
import { SettingsService } from './settings.service.js';

@Global()
@Module({
  controllers: [SettingsController],
  providers: [SettingsService, CategoriesService],
  exports: [SettingsService, CategoriesService],
})
export class SettingsModule {}

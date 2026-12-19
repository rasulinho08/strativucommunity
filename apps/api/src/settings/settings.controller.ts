import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  eventCategoryInputSchema,
  eventCategoryUpdateSchema,
  SETTING_KEYS,
  SETTING_SCHEMAS,
  type EventCategory,
  type SettingKey,
  type SiteSettings,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { ApiException } from '#/common/api.exception.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { CategoriesService } from './categories.service.js';
import { SettingsService } from './settings.service.js';

class CategoryBody extends createZodDto(eventCategoryInputSchema) {}
class CategoryUpdateBody extends createZodDto(eventCategoryUpdateSchema) {}

@ApiTags('settings')
@Controller()
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly categories: CategoriesService,
    private readonly activity: ActivityService,
  ) {}

  @Get('settings')
  @ApiOperation({
    summary: 'Public site settings (announcement, seasonal theme, mentorship programme)',
  })
  all(): Promise<SiteSettings> {
    return this.settings.all();
  }

  @Get('event-categories')
  @ApiOperation({ summary: 'Active event types' })
  activeCategories(): Promise<EventCategory[]> {
    return this.categories.list(false);
  }

  @Put('admin/settings/:key')
  @AdminOnly()
  @ApiOperation({ summary: 'Replace one settings group' })
  async update(
    @Param('key') key: string,
    @Body() body: unknown,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<SiteSettings[SettingKey]> {
    if (!(SETTING_KEYS as string[]).includes(key)) {
      throw new ApiException(404, 'NOT_FOUND', 'Unknown settings group.');
    }
    const k = key as SettingKey;
    const parsed = SETTING_SCHEMAS[k].safeParse(body);
    if (!parsed.success) {
      throw new ApiException(400, 'VALIDATION_FAILED', 'Request validation failed.', {
        fieldErrors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
          code: issue.code,
        })),
      });
    }
    const saved = await this.settings.update(k, parsed.data as SiteSettings[typeof k]);
    await this.activity.audit(actor, 'settings.update', client, {
      type: 'settings',
      id: k,
      label: k,
    });
    return saved;
  }

  @Get('admin/event-categories')
  @AdminOnly()
  adminCategories(): Promise<EventCategory[]> {
    return this.categories.list(true);
  }

  @Post('admin/event-categories')
  @AdminOnly()
  @ApiBody({ schema: CategoryBody.jsonSchema })
  async createCategory(
    @Body() body: CategoryBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<EventCategory> {
    const category = await this.categories.create(body);
    await this.activity.audit(actor, 'event_category.create', client, {
      type: 'event_category',
      id: category.id,
      label: category.slug,
    });
    return category;
  }

  @Patch('admin/event-categories/:id')
  @AdminOnly()
  @ApiBody({ schema: CategoryUpdateBody.jsonSchema })
  async updateCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CategoryUpdateBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<EventCategory> {
    const category = await this.categories.update(id, body);
    await this.activity.audit(actor, 'event_category.update', client, {
      type: 'event_category',
      id,
      label: category.slug,
    });
    return category;
  }

  @Delete('admin/event-categories/:id')
  @AdminOnly()
  @HttpCode(204)
  async removeCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const slug = await this.categories.remove(id);
    await this.activity.audit(actor, 'event_category.delete', client, {
      type: 'event_category',
      id,
      label: slug,
    });
  }
}

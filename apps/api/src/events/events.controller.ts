import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  blogListQuerySchema,
  eventInputSchema,
  eventUpdateSchema,
  eventsQuerySchema,
  registrationActionSchema,
  type AdminEvent,
  type EventDetail,
  type EventList,
  type EventRegistrationItem,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import {
  AdminOnly,
  Authenticated,
  CurrentMember,
  OptionalAuth,
  OptionalMember,
} from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { EventsService } from './events.service.js';

class EventsQuery extends createZodDto(eventsQuerySchema) {}
class PageQuery extends createZodDto(blogListQuerySchema) {}
class EventBody extends createZodDto(eventInputSchema) {}
class EventUpdateBody extends createZodDto(eventUpdateSchema) {}
class RegistrationBody extends createZodDto(registrationActionSchema) {}

@ApiTags('events')
@Controller()
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly activity: ActivityService,
    private readonly config: AppConfigService,
  ) {}

  @Get('events')
  @ApiOperation({ summary: 'Upcoming or past events' })
  list(@Query() query: EventsQuery): Promise<EventList> {
    return this.events.list(query.when, query.page);
  }

  @Get('events/:slug')
  @OptionalAuth()
  @ApiOperation({ summary: 'One event (with my registration when signed in)' })
  get(@Param('slug') slug: string, @OptionalMember() viewer: Member | null): Promise<EventDetail> {
    return this.events.get(slug, viewer);
  }

  @Get('events/:slug/calendar.ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="event.ics"')
  @ApiOperation({ summary: 'Add to calendar' })
  ics(@Param('slug') slug: string): Promise<string> {
    return this.events.ics(slug, this.config.get('PUBLIC_SITE_URL'));
  }

  @Post('events/:slug/registration')
  @Authenticated()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register (or join the waitlist)' })
  register(@Param('slug') slug: string, @CurrentMember() member: Member): Promise<EventDetail> {
    return this.events.register(slug, member);
  }

  @Delete('events/:slug/registration')
  @Authenticated()
  @ApiOperation({ summary: 'Cancel my registration' })
  cancel(@Param('slug') slug: string, @CurrentMember() member: Member): Promise<EventDetail> {
    return this.events.cancel(slug, member);
  }

  // --- admin ----------------------------------------------------------------------------------

  @Get('admin/events')
  @AdminOnly()
  adminList(@Query() query: PageQuery, @CurrentMember() actor: Member) {
    return this.events.adminList(query.page, actor);
  }

  @Get('admin/events/:id')
  @AdminOnly()
  adminGet(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
  ): Promise<AdminEvent> {
    return this.events.adminGet(id, actor);
  }

  @Post('admin/events')
  @AdminOnly()
  @ApiBody({ schema: EventBody.jsonSchema })
  async create(
    @Body() body: EventBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminEvent> {
    const event = await this.events.create(body, actor);
    await this.activity.audit(actor, 'event.create', client, {
      type: 'event',
      id: event.id,
      label: event.title,
    });
    return event;
  }

  @Patch('admin/events/:id')
  @AdminOnly()
  @ApiBody({ schema: EventUpdateBody.jsonSchema })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: EventUpdateBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminEvent> {
    const event = await this.events.update(id, body, actor);
    await this.activity.audit(actor, 'event.update', client, {
      type: 'event',
      id,
      label: event.title,
    });
    return event;
  }

  @Delete('admin/events/:id')
  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const title = await this.events.remove(id);
    await this.activity.audit(actor, 'event.delete', client, { type: 'event', id, label: title });
  }

  @Get('admin/events/:id/registrations')
  @AdminOnly()
  registrations(@Param('id', new ParseUUIDPipe()) id: string): Promise<EventRegistrationItem[]> {
    return this.events.registrations(id);
  }

  @Get('admin/events/:id/registrations.csv')
  @AdminOnly()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="registrations.csv"')
  @Header('Cache-Control', 'no-store')
  async csv(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<string> {
    await this.activity.audit(actor, 'event.export', client, { type: 'event', id });
    return this.events.registrationsCsv(id);
  }

  @Patch('admin/events/:id/registrations/:registrationId')
  @AdminOnly()
  @ApiBody({ schema: RegistrationBody.jsonSchema })
  setRegistration(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
    @Body() body: RegistrationBody,
  ): Promise<EventRegistrationItem> {
    return this.events.setRegistration(id, registrationId, body.status);
  }
}

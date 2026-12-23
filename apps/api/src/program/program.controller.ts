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
  Query,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminProgramListQuerySchema,
  applicationListQuerySchema,
  bookingInputSchema,
  importApplicationsSchema,
  sessionFeedbackSchema,
  updateApplicationSchema,
  type AdminProgramOverview,
  type ApplicationList,
  type ImportApplicationsResult,
  type MentorBookingList,
  type MentorPage,
  type ProgramOverview,
  type SessionFeedbackList,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, CurrentMember, OptionalAuth, OptionalMember } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { StrictThrottle } from '#/common/throttle.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { ApplicationsService } from './applications.service.js';
import { ProgramService } from './program.service.js';

class BookingBody extends createZodDto(bookingInputSchema) {}
class SessionFeedbackBody extends createZodDto(sessionFeedbackSchema) {}
class ListQuery extends createZodDto(adminProgramListQuerySchema) {}
class ImportBody extends createZodDto(importApplicationsSchema) {}
class ApplicationBody extends createZodDto(updateApplicationSchema) {}
class ApplicationQuery extends createZodDto(applicationListQuerySchema) {}

@ApiTags('mentorship program')
@Controller()
export class ProgramController {
  constructor(
    private readonly program: ProgramService,
    private readonly applications: ApplicationsService,
    private readonly activity: ActivityService,
  ) {}

  @Get('mentorship')
  @ApiOperation({ summary: 'Programme settings, mentors and headline numbers' })
  overview(): Promise<ProgramOverview> {
    return this.program.overview();
  }

  @Get('mentorship/mentors/:handle')
  @ApiOperation({ summary: 'A mentor page' })
  mentor(@Param('handle') handle: string): Promise<MentorPage> {
    return this.program.mentor(handle);
  }

  @Post('mentorship/bookings')
  @HttpCode(201)
  @OptionalAuth()
  @StrictThrottle()
  @ApiOperation({ summary: 'Record a session booked through the Calendly embed' })
  @ApiBody({ schema: BookingBody.jsonSchema })
  book(@Body() body: BookingBody, @OptionalMember() viewer: Member | null): Promise<{ ok: true }> {
    return this.program.book(body, viewer);
  }

  @Post('mentorship/feedback')
  @HttpCode(201)
  @OptionalAuth()
  @StrictThrottle()
  @ApiOperation({ summary: 'Feedback after a mentoring session' })
  @ApiBody({ schema: SessionFeedbackBody.jsonSchema })
  feedback(
    @Body() body: SessionFeedbackBody,
    @OptionalMember() viewer: Member | null,
  ): Promise<{ ok: true }> {
    return this.program.feedback(body, viewer);
  }

  @Get('admin/mentorship/overview')
  @AdminOnly()
  adminOverview(): Promise<AdminProgramOverview> {
    return this.program.adminOverview();
  }

  @Get('admin/mentorship/bookings')
  @AdminOnly()
  bookings(@Query() query: ListQuery): Promise<MentorBookingList> {
    return this.program.bookings(query);
  }

  @Get('admin/mentorship/feedback')
  @AdminOnly()
  feedbackList(@Query() query: ListQuery): Promise<SessionFeedbackList> {
    return this.program.feedbackList(query);
  }

  @Get('admin/mentorship/applications')
  @AdminOnly()
  applicationList(@Query() query: ApplicationQuery): Promise<ApplicationList> {
    return this.applications.list(query);
  }

  @Post('admin/mentorship/applications/import')
  @HttpCode(200)
  @AdminOnly()
  @ApiOperation({ summary: "Import the Google Form's responses; repeats are skipped" })
  @ApiBody({ schema: ImportBody.jsonSchema })
  async importApplications(
    @Body() body: ImportBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<ImportApplicationsResult> {
    const result = await this.applications.import(body.rows);
    if (result.created)
      await this.activity.audit(actor, 'mentorship.import', client, {
        type: 'mentorship_application',
        label: String(result.created),
      });
    return result;
  }

  @Patch('admin/mentorship/applications/:id')
  @AdminOnly()
  @ApiBody({ schema: ApplicationBody.jsonSchema })
  async updateApplication(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ApplicationBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<{ ok: true }> {
    const row = await this.applications.update(id, body);
    await this.activity.audit(actor, 'mentorship.application_update', client, {
      type: 'mentorship_application',
      id,
      label: row.stage,
    });
    return { ok: true };
  }

  /** The log keeps no name or email, so a deleted applicant is really gone. */
  @Delete('admin/mentorship/applications/:id')
  @HttpCode(204)
  @AdminOnly()
  async removeApplication(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    await this.applications.remove(id);
    await this.activity.audit(actor, 'mentorship.application_delete', client, {
      type: 'mentorship_application',
      id,
    });
  }
}

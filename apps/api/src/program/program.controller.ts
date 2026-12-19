import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminProgramListQuerySchema,
  bookingInputSchema,
  sessionFeedbackSchema,
  type AdminProgramOverview,
  type MentorBookingList,
  type MentorPage,
  type ProgramOverview,
  type SessionFeedbackList,
} from '@strativu/shared';
import { AdminOnly, OptionalAuth, OptionalMember } from '#/auth/auth.guard.js';
import { StrictThrottle } from '#/common/throttle.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { ProgramService } from './program.service.js';

class BookingBody extends createZodDto(bookingInputSchema) {}
class SessionFeedbackBody extends createZodDto(sessionFeedbackSchema) {}
class ListQuery extends createZodDto(adminProgramListQuerySchema) {}

@ApiTags('mentorship program')
@Controller()
export class ProgramController {
  constructor(private readonly program: ProgramService) {}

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
}

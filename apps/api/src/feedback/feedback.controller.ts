import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminFeedbackQuerySchema,
  feedbackInputSchema,
  type FeedbackItem,
  type FeedbackList,
  type FeedbackOverview,
} from '@strativu/shared';
import { AdminOnly, Authenticated, CurrentMember } from '#/auth/auth.guard.js';
import { StrictThrottle } from '#/common/throttle.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { FeedbackService } from './feedback.service.js';

class FeedbackBody extends createZodDto(feedbackInputSchema) {}
class FeedbackQuery extends createZodDto(adminFeedbackQuerySchema) {}

@ApiTags('feedback')
@Controller()
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post('feedback')
  @Authenticated()
  @StrictThrottle()
  @ApiOperation({ summary: 'Rate an event, a mentor, a mentee or the platform' })
  @ApiBody({ schema: FeedbackBody.jsonSchema })
  create(@CurrentMember() member: Member, @Body() body: FeedbackBody): Promise<FeedbackItem> {
    return this.feedback.create(member, body);
  }

  @Get('admin/feedback')
  @AdminOnly()
  list(@Query() query: FeedbackQuery): Promise<FeedbackList> {
    return this.feedback.list(query);
  }

  @Get('admin/feedback/overview')
  @AdminOnly()
  overview(): Promise<FeedbackOverview> {
    return this.feedback.overview();
  }
}

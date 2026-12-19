import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  analyticsQuerySchema,
  collectPageViewSchema,
  type AnalyticsOverview,
  type LiveActivity,
} from '@strativu/shared';
import { AdminOnly } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import { AnalyticsService } from './analytics.service.js';

class CollectBody extends createZodDto(collectPageViewSchema) {}
class RangeQuery extends createZodDto(analyticsQuerySchema) {}

@ApiTags('analytics')
@Controller()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Post('analytics/collect')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Record a page view (cookie-free, anonymous)' })
  @ApiBody({ schema: CollectBody.jsonSchema })
  async collect(
    @Body() body: CollectBody,
    @Client() client: ClientContext,
    @Headers('dnt') dnt: string | undefined,
    @Headers('sec-gpc') gpc: string | undefined,
  ): Promise<void> {
    await this.analytics.collect(body, client, dnt === '1' || gpc === '1');
  }

  @Get('admin/analytics/overview')
  @AdminOnly()
  @ApiOperation({ summary: 'Traffic, sign-ups and active members for a period' })
  overview(@Query() query: RangeQuery): Promise<AnalyticsOverview> {
    return this.analytics.overview(query.range);
  }

  @Get('admin/analytics/live')
  @AdminOnly()
  @ApiOperation({ summary: 'Visitors and members online right now, latest page views' })
  live(): Promise<LiveActivity> {
    return this.analytics.live();
  }
}

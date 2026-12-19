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
  adminSubscribersQuerySchema,
  blogListQuerySchema,
  campaignInputSchema,
  campaignTestSchema,
  campaignUpdateSchema,
  newsletterSubscribeSchema,
  newsletterTokenSchema,
  type MailStatus,
  type NewsletterCampaign,
  type NewsletterCampaignList,
  type NewsletterStats,
  type NewsletterSubscriberList,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { StrictThrottle } from '#/common/throttle.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { NewsletterService } from './newsletter.service.js';

class SubscribeBody extends createZodDto(newsletterSubscribeSchema) {}
class TokenBody extends createZodDto(newsletterTokenSchema) {}
class SubscribersQuery extends createZodDto(adminSubscribersQuerySchema) {}
class PageQuery extends createZodDto(blogListQuerySchema) {}
class CampaignBody extends createZodDto(campaignInputSchema) {}
class CampaignUpdateBody extends createZodDto(campaignUpdateSchema) {}
class TestBody extends createZodDto(campaignTestSchema) {}

/** Public newsletter endpoints (subscribe, confirm, unsubscribe). */
@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Post('subscribe')
  @HttpCode(HttpStatus.ACCEPTED)
  @StrictThrottle()
  @ApiOperation({ summary: 'Subscribe; a confirmation email is sent (double opt-in)' })
  @ApiBody({ schema: SubscribeBody.jsonSchema })
  async subscribe(@Body() body: SubscribeBody): Promise<{ status: 'pending' }> {
    await this.newsletter.subscribe(body);
    return { status: 'pending' };
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @StrictThrottle()
  @ApiOperation({ summary: 'Confirm a subscription with the token from the email' })
  @ApiBody({ schema: TokenBody.jsonSchema })
  confirm(@Body() body: TokenBody): Promise<{ email: string }> {
    return this.newsletter.confirm(body.token);
  }

  @Post('unsubscribe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unsubscribe with the token from any newsletter email' })
  @ApiBody({ schema: TokenBody.jsonSchema })
  unsubscribe(@Body() body: TokenBody): Promise<{ email: string }> {
    return this.newsletter.unsubscribe(body.token);
  }

  /** RFC 8058 one-click unsubscribe (mail apps POST here from the List-Unsubscribe header). */
  @Post('unsubscribe/:token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'One-click unsubscribe (List-Unsubscribe-Post)' })
  async oneClick(@Param() params: TokenBody): Promise<void> {
    await this.newsletter.unsubscribe(params.token);
  }
}

@ApiTags('admin')
@Controller('admin/newsletter')
@AdminOnly()
export class AdminNewsletterController {
  constructor(
    private readonly newsletter: NewsletterService,
    private readonly activity: ActivityService,
  ) {}

  @Get('status')
  @ApiOperation({ summary: 'Is email sending configured?' })
  status(): MailStatus {
    return this.newsletter.mailStatus();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Subscriber counts' })
  stats(): Promise<NewsletterStats> {
    return this.newsletter.stats();
  }

  @Get('subscribers')
  @ApiOperation({ summary: 'Search and page through subscribers' })
  subscribers(@Query() query: SubscribersQuery): Promise<NewsletterSubscriberList> {
    return this.newsletter.subscribers(query);
  }

  @Get('subscribers/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="strativu-newsletter.csv"')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Export subscribers (same filters as the list) as CSV' })
  async exportCsv(
    @Query() query: SubscribersQuery,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<string> {
    await this.activity.audit(actor, 'newsletter.export', client);
    return this.newsletter.exportCsv(query);
  }

  @Delete('subscribers/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Erase a subscriber' })
  async deleteSubscriber(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const email = await this.newsletter.deleteSubscriber(id);
    await this.activity.audit(actor, 'newsletter.subscriber_delete', client, {
      type: 'subscriber',
      id,
      label: email,
    });
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'Campaigns, newest first' })
  campaigns(@Query() query: PageQuery): Promise<NewsletterCampaignList> {
    return this.newsletter.campaigns(query.page);
  }

  @Get('campaigns/:id')
  @ApiOperation({ summary: 'One campaign' })
  campaign(@Param('id', new ParseUUIDPipe()) id: string): Promise<NewsletterCampaign> {
    return this.newsletter.campaign(id);
  }

  @Post('campaigns')
  @ApiOperation({ summary: 'Create a draft campaign' })
  @ApiBody({ schema: CampaignBody.jsonSchema })
  async create(
    @Body() body: CampaignBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<NewsletterCampaign> {
    const campaign = await this.newsletter.createCampaign(actor, body);
    await this.activity.audit(
      actor,
      'newsletter.campaign_create',
      client,
      campaignTarget(campaign),
    );
    return campaign;
  }

  @Patch('campaigns/:id')
  @ApiOperation({ summary: 'Edit a draft campaign' })
  @ApiBody({ schema: CampaignUpdateBody.jsonSchema })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CampaignUpdateBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<NewsletterCampaign> {
    const campaign = await this.newsletter.updateCampaign(id, body);
    await this.activity.audit(
      actor,
      'newsletter.campaign_update',
      client,
      campaignTarget(campaign),
    );
    return campaign;
  }

  @Delete('campaigns/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a campaign (not while sending)' })
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const subject = await this.newsletter.deleteCampaign(id);
    await this.activity.audit(actor, 'newsletter.campaign_delete', client, {
      type: 'campaign',
      id,
      label: subject,
    });
  }

  @Post('campaigns/:id/test')
  @HttpCode(HttpStatus.NO_CONTENT)
  @StrictThrottle()
  @ApiOperation({ summary: 'Send the campaign to one address to check it' })
  @ApiBody({ schema: TestBody.jsonSchema })
  async test(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: TestBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    await this.newsletter.sendTest(id, body.email);
    await this.activity.audit(actor, 'newsletter.campaign_test', client, {
      type: 'campaign',
      id,
      label: body.email,
    });
  }

  @Post('campaigns/:id/send')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send to all confirmed subscribers (runs in the background)' })
  async send(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<NewsletterCampaign> {
    const campaign = await this.newsletter.startSend(id);
    await this.activity.audit(actor, 'newsletter.campaign_send', client, campaignTarget(campaign));
    return campaign;
  }
}

function campaignTarget(campaign: NewsletterCampaign) {
  return { type: 'campaign', id: campaign.id, label: campaign.subject };
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  spotlightInputSchema,
  type AdminSpotlightItem,
  type MediaAsset,
  type SpotlightItem,
} from '@strativu/shared';
import type { Request, Response } from 'express';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { SpotlightService } from './spotlight.service.js';

class SpotlightBody extends createZodDto(spotlightInputSchema) {}

@ApiTags('spotlight')
@Controller()
export class SpotlightController {
  constructor(
    private readonly spotlight: SpotlightService,
    private readonly activity: ActivityService,
  ) {}

  @Get('spotlight')
  @ApiOperation({ summary: 'Posters shown at the top of the home page right now' })
  live(): Promise<SpotlightItem[]> {
    return this.spotlight.live();
  }

  @Get('media/:id')
  @ApiOperation({ summary: 'An uploaded image' })
  async media(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.spotlight.file(id);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', file.etag);
    if (req.headers['if-none-match'] === file.etag) {
      res.status(304).end();
      return;
    }
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Length', String(file.data.length));
    res.end(file.data);
  }

  @Post('admin/media')
  @AdminOnly()
  @ApiOperation({ summary: 'Upload an image (raw body, image/* content type)' })
  async upload(
    @Req() req: Request,
    @Headers('content-type') contentType: string | undefined,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<MediaAsset> {
    const asset = await this.spotlight.upload(req.body, contentType);
    await this.activity.audit(actor, 'media.upload', client, {
      type: 'media',
      id: asset.id,
      label: `${asset.mime} ${Math.round(asset.size / 1024)} KB`,
    });
    return asset;
  }

  @Get('admin/spotlight')
  @AdminOnly()
  list(): Promise<AdminSpotlightItem[]> {
    return this.spotlight.list();
  }

  @Post('admin/spotlight')
  @AdminOnly()
  @ApiBody({ schema: SpotlightBody.jsonSchema })
  async create(
    @Body() body: SpotlightBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminSpotlightItem> {
    const item = await this.spotlight.create(body);
    await this.activity.audit(actor, 'spotlight.create', client, {
      type: 'spotlight',
      id: item.id,
      label: item.title.en,
    });
    return item;
  }

  @Put('admin/spotlight/:id')
  @AdminOnly()
  @ApiBody({ schema: SpotlightBody.jsonSchema })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SpotlightBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminSpotlightItem> {
    const item = await this.spotlight.update(id, body);
    await this.activity.audit(actor, 'spotlight.update', client, {
      type: 'spotlight',
      id: item.id,
      label: item.title.en,
    });
    return item;
  }

  @Delete('admin/spotlight/:id')
  @AdminOnly()
  @HttpCode(204)
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const row = await this.spotlight.remove(id);
    await this.activity.audit(actor, 'spotlight.delete', client, {
      type: 'spotlight',
      id,
      label: row.titleEn,
    });
  }
}

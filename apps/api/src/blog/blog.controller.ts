import {
  Body,
  Controller,
  Delete,
  Get,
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
  adminBlogListQuerySchema,
  adminBlogPostInputSchema,
  adminBlogPostUpdateSchema,
  blogListQuerySchema,
  importLinkSchema,
  importMediumSchema,
  memberPostSchema,
  type MemberPostSummary,
  type AdminBlogList,
  type AdminBlogPost,
  type BlogImportResult,
  type BlogList,
  type BlogPost,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, Authenticated, CurrentMember } from '#/auth/auth.guard.js';
import { StrictThrottle } from '#/common/throttle.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { BlogImportService } from './blog-import.service.js';
import { BlogService } from './blog.service.js';

const blogTarget = (post: AdminBlogPost) => ({ type: 'blog', id: post.id, label: post.title });

class SubmissionBody extends createZodDto(memberPostSchema) {}
class ListQuery extends createZodDto(blogListQuerySchema) {}
class AdminListQuery extends createZodDto(adminBlogListQuerySchema) {}
class CreatePostBody extends createZodDto(adminBlogPostInputSchema) {}
class UpdatePostBody extends createZodDto(adminBlogPostUpdateSchema) {}
class ImportMediumBody extends createZodDto(importMediumSchema) {}
class ImportLinkBody extends createZodDto(importLinkSchema) {}

/** What visitors read: published posts only. */
@ApiTags('blog')
@Controller('blog')
export class BlogController {
  constructor(private readonly blog: BlogService) {}

  @Get('posts')
  @ApiOperation({ summary: 'Published posts, newest first' })
  list(@Query() query: ListQuery): Promise<BlogList> {
    return this.blog.listPublished(query.page);
  }

  @Post('submissions')
  @Authenticated()
  @StrictThrottle()
  @ApiOperation({ summary: 'Send a post for review (members)' })
  @ApiBody({ schema: SubmissionBody.jsonSchema })
  submit(
    @CurrentMember() member: Member,
    @Body() body: SubmissionBody,
  ): Promise<MemberPostSummary> {
    return this.blog.submit(member, body);
  }

  @Get('submissions/mine')
  @Authenticated()
  @ApiOperation({ summary: 'Posts I have sent' })
  mine(@CurrentMember() member: Member): Promise<MemberPostSummary[]> {
    return this.blog.submissions(member);
  }

  @Get('posts/:slug')
  @ApiOperation({ summary: 'One published post' })
  get(@Param('slug') slug: string): Promise<BlogPost> {
    return this.blog.getPublished(slug);
  }
}

/** Writing and importing posts. */
@ApiTags('admin')
@Controller('admin/blog')
@AdminOnly()
export class AdminBlogController {
  constructor(
    private readonly blog: BlogService,
    private readonly imports: BlogImportService,
    private readonly activity: ActivityService,
  ) {}

  @Get('posts')
  @ApiOperation({ summary: 'All posts, drafts included' })
  list(@Query() query: AdminListQuery): Promise<AdminBlogList> {
    return this.blog.listAll(query.page, query.status);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'One post, any status' })
  get(@Param('id', new ParseUUIDPipe()) id: string): Promise<AdminBlogPost> {
    return this.blog.get(id);
  }

  @Post('posts')
  @ApiOperation({ summary: 'Write a post (or add a link card by hand)' })
  @ApiBody({ schema: CreatePostBody.jsonSchema })
  async create(
    @Body() body: CreatePostBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminBlogPost> {
    const post = await this.blog.create(body);
    await this.activity.audit(actor, 'blog.create', client, blogTarget(post));
    return post;
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Edit, publish or unpublish a post' })
  @ApiBody({ schema: UpdatePostBody.jsonSchema })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdatePostBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminBlogPost> {
    const post = await this.blog.update(id, body);
    await this.activity.audit(actor, 'blog.update', client, blogTarget(post));
    return post;
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a post' })
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const post = await this.blog.get(id);
    await this.blog.remove(id);
    await this.activity.audit(actor, 'blog.delete', client, blogTarget(post));
  }

  @Post('import/medium')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Import the latest articles of a Medium author or publication (RSS)' })
  @ApiBody({ schema: ImportMediumBody.jsonSchema })
  async importMedium(
    @Body() body: ImportMediumBody,
    @CurrentMember() member: Member,
    @Client() client: ClientContext,
  ): Promise<BlogImportResult> {
    const result = await this.imports.importMedium(body, member.name);
    await this.activity.audit(member, 'blog.import_medium', client, {
      type: 'medium',
      label: `${body.source} (+${result.created})`,
    });
    return result;
  }

  @Post('import/link')
  @ApiOperation({ summary: 'Add a LinkedIn post or article as a link card' })
  @ApiBody({ schema: ImportLinkBody.jsonSchema })
  async importLink(
    @Body() body: ImportLinkBody,
    @CurrentMember() member: Member,
    @Client() client: ClientContext,
  ): Promise<AdminBlogPost> {
    const post = await this.imports.importLink(body, member.name);
    await this.activity.audit(member, 'blog.import_link', client, blogTarget(post));
    return post;
  }
}

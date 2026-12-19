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
  type AdminBlogList,
  type AdminBlogPost,
  type BlogImportResult,
  type BlogList,
  type BlogPost,
} from '@strativu/shared';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { BlogImportService } from './blog-import.service.js';
import { BlogService } from './blog.service.js';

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
  create(@Body() body: CreatePostBody): Promise<AdminBlogPost> {
    return this.blog.create(body);
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Edit, publish or unpublish a post' })
  @ApiBody({ schema: UpdatePostBody.jsonSchema })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdatePostBody,
  ): Promise<AdminBlogPost> {
    return this.blog.update(id, body);
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a post' })
  remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.blog.remove(id);
  }

  @Post('import/medium')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Import the latest articles of a Medium author or publication (RSS)' })
  @ApiBody({ schema: ImportMediumBody.jsonSchema })
  importMedium(
    @Body() body: ImportMediumBody,
    @CurrentMember() member: Member,
  ): Promise<BlogImportResult> {
    return this.imports.importMedium(body, member.name);
  }

  @Post('import/link')
  @ApiOperation({ summary: 'Add a LinkedIn post or article as a link card' })
  @ApiBody({ schema: ImportLinkBody.jsonSchema })
  importLink(
    @Body() body: ImportLinkBody,
    @CurrentMember() member: Member,
  ): Promise<AdminBlogPost> {
    return this.imports.importLink(body, member.name);
  }
}

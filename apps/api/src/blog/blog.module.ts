import { Module } from '@nestjs/common';
import { BlogImportService } from './blog-import.service.js';
import { AdminBlogController, BlogController } from './blog.controller.js';
import { BlogService } from './blog.service.js';

@Module({
  controllers: [BlogController, AdminBlogController],
  providers: [BlogService, BlogImportService],
})
export class BlogModule {}

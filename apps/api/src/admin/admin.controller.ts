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
  Query,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminMembersQuerySchema,
  adminUpdateMemberSchema,
  type AdminMember,
  type AdminStats,
  type Paginated,
} from '@strativu/shared';
import { AdminOnly } from '#/auth/auth.guard.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import { AdminService } from './admin.service.js';

class MembersQuery extends createZodDto(adminMembersQuerySchema) {}
class UpdateMemberBody extends createZodDto(adminUpdateMemberSchema) {}

@ApiTags('admin')
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Member counts for the dashboard' })
  stats(): Promise<AdminStats> {
    return this.admin.stats();
  }

  @Get('members')
  @ApiOperation({ summary: 'Search and page through members' })
  list(@Query() query: MembersQuery): Promise<Paginated<AdminMember>> {
    return this.admin.list(query);
  }

  @Get('members/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="strativu-members.csv"')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Export members (same filters as the list) as CSV' })
  exportCsv(@Query() query: MembersQuery): Promise<string> {
    return this.admin.exportCsv(query);
  }

  @Get('members/:id')
  @ApiOperation({ summary: 'One member' })
  get(@Param('id', new ParseUUIDPipe()) id: string): Promise<AdminMember> {
    return this.admin.get(id);
  }

  @Patch('members/:id')
  @ApiOperation({ summary: 'Change journey stage and/or role' })
  @ApiBody({ schema: UpdateMemberBody.jsonSchema })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateMemberBody,
  ): Promise<AdminMember> {
    return this.admin.update(id, body);
  }

  @Delete('members/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a member and their sessions' })
  remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.admin.remove(id);
  }
}

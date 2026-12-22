import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { Role } from '../user/entities/user.entity.js';
import { MarkReadDto, MessageQueryDto } from './dto/message-cursor.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { SupportService } from './support.service.js';

/** Hộp thư tư vấn dành cho nhân viên và quản trị viên. */
@Controller('support/staff/conversations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STAFF, Role.ADMIN)
export class SupportStaffController {
  constructor(private readonly support: SupportService) {}

  @Get()
  list() {
    return this.support.listConversations();
  }

  @Get(':id/messages')
  getThread(@Param('id', ParseUUIDPipe) id: string, @Query() query: MessageQueryDto) {
    return this.support.getThread(id, query.after);
  }

  @Post(':id/messages')
  send(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.support.sendAsStaff(user.id, id, dto);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MarkReadDto) {
    return this.support.markReadAsStaff(id, dto.messageId);
  }
}

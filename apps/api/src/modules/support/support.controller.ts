import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { MarkReadDto, MessageQueryDto } from './dto/message-cursor.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { SupportService } from './support.service.js';

/** Khách hàng nhắn tin với nhân viên tư vấn. */
@Controller('support')
@UseGuards(JwtAuthGuard)
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Get('messages')
  getThread(@CurrentUser() user: AuthenticatedUser, @Query() query: MessageQueryDto) {
    return this.support.getOwnThread(user.id, query.after);
  }

  @Post('messages')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  send(@CurrentUser() user: AuthenticatedUser, @Body() dto: SendMessageDto) {
    return this.support.sendAsCustomer(user.id, dto);
  }

  @Post('read')
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(@CurrentUser() user: AuthenticatedUser, @Body() dto: MarkReadDto) {
    return this.support.markReadAsCustomer(user.id, dto.messageId);
  }
}

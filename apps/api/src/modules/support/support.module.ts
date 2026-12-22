import { Body, Controller, Get, HttpCode, Inject, Module, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { supportCursorSchema, supportMessageSchema, supportReadSchema } from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { SupportService, type NewMessage } from './support.service.js';

const uuid = z.string().uuid();
type Cursor = z.infer<typeof supportCursorSchema>;
type Read = z.infer<typeof supportReadSchema>;

/** Khách hàng nhắn tin với nhân viên tư vấn. */
@Controller('support')
export class SupportController {
  constructor(@Inject(SupportService) private readonly support: SupportService) {}

  @Get('messages')
  thread(@CurrentUser() user: AuthUser, @Query(zod(supportCursorSchema)) q: Cursor) {
    return this.support.ownThread(user.id, q.after);
  }

  @Post('messages')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  send(@CurrentUser() user: AuthUser, @Body(zod(supportMessageSchema)) body: NewMessage) {
    return this.support.sendAsCustomer(user.id, body);
  }

  @Post('read')
  @HttpCode(204)
  read(@CurrentUser() user: AuthUser, @Body(zod(supportReadSchema)) body: Read) {
    return this.support.markReadAsCustomer(user.id, body.messageId);
  }
}

/** Hộp thư tư vấn dành cho nhân viên và quản trị viên. */
@Roles('staff', 'admin')
@Controller('support/staff/conversations')
export class SupportStaffController {
  constructor(@Inject(SupportService) private readonly support: SupportService) {}

  @Get()
  list() {
    return this.support.conversations();
  }

  @Get(':id/messages')
  thread(@Param('id', zod(uuid)) id: string, @Query(zod(supportCursorSchema)) q: Cursor) {
    return this.support.thread(id, q.after);
  }

  @Post(':id/messages')
  send(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string, @Body(zod(supportMessageSchema)) body: NewMessage) {
    return this.support.sendAsStaff(user.id, id, body);
  }

  @Post(':id/read')
  @HttpCode(204)
  read(@Param('id', zod(uuid)) id: string, @Body(zod(supportReadSchema)) body: Read) {
    return this.support.markReadAsStaff(id, body.messageId);
  }
}

@Module({
  controllers: [SupportController, SupportStaffController],
  providers: [SupportService],
})
export class SupportModule {}

import { Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { pageQuerySchema } from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { NotificationService } from './notification.service.js';

const uuid = z.string().uuid();

@Controller('notifications')
export class NotificationController {
  constructor(@Inject(NotificationService) private readonly service: NotificationService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query(zod(pageQuerySchema)) q: z.infer<typeof pageQuerySchema>) {
    return this.service.list(user.id, q.page, q.pageSize);
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() user: AuthUser) {
    return { count: await this.service.unreadCount(user.id) };
  }

  @Post('read-all')
  @HttpCode(204)
  async readAll(@CurrentUser() user: AuthUser): Promise<void> {
    await this.service.markAllRead(user.id);
  }

  @Post(':id/read')
  @HttpCode(204)
  async read(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string): Promise<void> {
    await this.service.markRead(user.id, id);
  }
}

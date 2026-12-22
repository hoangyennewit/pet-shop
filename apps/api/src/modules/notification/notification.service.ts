import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type EntityManager } from 'typeorm';
import type { NotificationDto, Paginated } from '@pet-shop/shared';
import { notFound } from '../../common/errors.js';
import { paginated } from '../../common/utils/pagination.js';
import { Notification } from '../../database/entities.js';

@Injectable()
export class NotificationService {
  constructor(@InjectRepository(Notification) private readonly repo: Repository<Notification>) {}

  /** Tạo thông báo trong cùng transaction với thao tác gây ra nó. */
  async create(
    manager: EntityManager,
    userId: string,
    data: { title: string; body: string; orderId?: string | null },
  ): Promise<void> {
    await manager.insert(Notification, { userId, title: data.title, body: data.body, orderId: data.orderId ?? null });
  }

  /** Thông báo cho mọi admin đang hoạt động. */
  async createForAdmins(manager: EntityManager, data: { title: string; body: string; orderId?: string | null }): Promise<void> {
    await manager.query(
      `INSERT INTO "notifications" ("userId","title","body","orderId")
       SELECT "id", $1, $2, $3 FROM "users" WHERE "role" = 'admin' AND "active" = true`,
      [data.title, data.body, data.orderId ?? null],
    );
  }

  async list(userId: string, page: number, pageSize: number): Promise<Paginated<NotificationDto>> {
    const [rows, total] = await this.repo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return paginated(rows.map(toDto), total, page, pageSize);
  }

  unreadCount(userId: string): Promise<number> {
    return this.repo.count({ where: { userId, read: false } });
  }

  async markRead(userId: string, id: string): Promise<void> {
    const res = await this.repo.update({ id, userId }, { read: true });
    if (!res.affected) throw notFound('NOTIFICATION_NOT_FOUND', 'Không tìm thấy thông báo');
  }

  async markAllRead(userId: string): Promise<void> {
    await this.repo.update({ userId, read: false }, { read: true });
  }
}

const toDto = (n: Notification): NotificationDto => ({
  id: n.id,
  title: n.title,
  body: n.body,
  orderId: n.orderId,
  read: n.read,
  createdAt: n.createdAt.toISOString(),
});

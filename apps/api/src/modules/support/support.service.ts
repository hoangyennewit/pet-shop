import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import type { SupportConversationDto, SupportMessageDto, SupportThreadDto } from '@pet-shop/shared';
import { notFound } from '../../common/errors.js';

export interface NewMessage {
  body: string;
  image?: string;
}

const COLUMNS = `m."id", m."fromStaff", u."fullName" AS "senderName", m."body", m."image", m."createdAt"`;

@Injectable()
export class SupportService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  // ---- Khách hàng: hội thoại luôn suy ra từ tài khoản đang đăng nhập ----

  async ownThread(customerId: string, after: number): Promise<SupportThreadDto> {
    const id = await this.conversationOf(customerId);
    if (!id) return { messages: [], unread: 0 };
    const [{ unread }] = await this.ds.query<{ unread: number }[]>(
      `SELECT COUNT(*)::int AS unread FROM "support_conversations" c
         JOIN "support_messages" m ON m."conversationId" = c."id"
        WHERE c."id" = $1 AND m."fromStaff" AND m."id" > c."customerLastReadId"`,
      [id],
    );
    return { messages: await this.messages(id, after), unread };
  }

  sendAsCustomer(customerId: string, message: NewMessage): Promise<SupportMessageDto> {
    return this.ds.transaction(async (m) => {
      // Câu lệnh này khóa dòng hội thoại nên id tin nhắn được commit theo thứ tự tăng dần.
      const [row] = await m.query<{ id: string }[]>(
        `INSERT INTO "support_conversations" ("customerId") VALUES ($1)
         ON CONFLICT ("customerId") DO UPDATE SET "lastMessageAt" = now() RETURNING "id"`,
        [customerId],
      );
      return this.insert(m, row.id, customerId, false, message);
    });
  }

  async markReadAsCustomer(customerId: string, messageId: number): Promise<void> {
    await this.ds.query(
      `UPDATE "support_conversations" SET "customerLastReadId" = GREATEST("customerLastReadId", $2) WHERE "customerId" = $1`,
      [customerId, messageId],
    );
  }

  // ---- Nhân viên ----

  conversations(): Promise<SupportConversationDto[]> {
    return this.ds.query<SupportConversationDto[]>(
      `SELECT c."id", u."fullName" AS "customerName", u."email" AS "customerEmail", c."lastMessageAt",
              COALESCE((SELECT CASE WHEN m."body" <> '' THEN m."body" ELSE '[Hình ảnh]' END
                          FROM "support_messages" m WHERE m."conversationId" = c."id"
                         ORDER BY m."id" DESC LIMIT 1), '') AS "lastMessage",
              (SELECT COUNT(*)::int FROM "support_messages" m
                WHERE m."conversationId" = c."id" AND NOT m."fromStaff" AND m."id" > c."staffLastReadId") AS unread
         FROM "support_conversations" c
         JOIN "users" u ON u."id" = c."customerId"
        ORDER BY c."lastMessageAt" DESC LIMIT 100`,
    );
  }

  async thread(conversationId: string, after: number): Promise<SupportThreadDto> {
    await this.assertExists(conversationId);
    return { messages: await this.messages(conversationId, after) };
  }

  async sendAsStaff(staffId: string, conversationId: string, message: NewMessage): Promise<SupportMessageDto> {
    await this.assertExists(conversationId);
    return this.ds.transaction(async (m) => {
      await m.query(`UPDATE "support_conversations" SET "lastMessageAt" = now() WHERE "id" = $1`, [conversationId]);
      return this.insert(m, conversationId, staffId, true, message);
    });
  }

  async markReadAsStaff(conversationId: string, messageId: number): Promise<void> {
    await this.ds.query(
      `UPDATE "support_conversations" SET "staffLastReadId" = GREATEST("staffLastReadId", $2) WHERE "id" = $1`,
      [conversationId, messageId],
    );
  }

  private async conversationOf(customerId: string): Promise<string | null> {
    const rows = await this.ds.query<{ id: string }[]>(`SELECT "id" FROM "support_conversations" WHERE "customerId" = $1`, [customerId]);
    return rows[0]?.id ?? null;
  }

  private async assertExists(id: string): Promise<void> {
    const rows = await this.ds.query<unknown[]>(`SELECT 1 FROM "support_conversations" WHERE "id" = $1`, [id]);
    if (!rows.length) throw notFound('CONVERSATION_NOT_FOUND', 'Không tìm thấy hội thoại');
  }

  /** 100 tin mới nhất sau mốc `after`, theo thứ tự cũ → mới. */
  private messages(conversationId: string, after: number): Promise<SupportMessageDto[]> {
    return this.ds.query<SupportMessageDto[]>(
      `SELECT * FROM (
         SELECT ${COLUMNS} FROM "support_messages" m LEFT JOIN "users" u ON u."id" = m."senderId"
          WHERE m."conversationId" = $1 AND m."id" > $2 ORDER BY m."id" DESC LIMIT 100
       ) latest ORDER BY "id"`,
      [conversationId, after],
    );
  }

  private async insert(m: EntityManager, conversationId: string, senderId: string, fromStaff: boolean, message: NewMessage): Promise<SupportMessageDto> {
    const rows = await m.query<SupportMessageDto[]>(
      `WITH m AS (
         INSERT INTO "support_messages" ("conversationId", "senderId", "fromStaff", "body", "image")
         VALUES ($1, $2, $3, $4, $5) RETURNING *
       )
       SELECT ${COLUMNS} FROM m LEFT JOIN "users" u ON u."id" = m."senderId"`,
      [conversationId, senderId, fromStaff, message.body, message.image ?? null],
    );
    return rows[0];
  }
}

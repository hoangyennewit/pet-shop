import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

export interface SupportMessageRow {
  id: number;
  fromStaff: boolean;
  senderName: string | null;
  body: string;
  image: string | null;
  createdAt: Date;
}

export interface SupportConversationRow {
  id: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastMessageAt: Date;
  unread: number;
}

export interface NewMessage {
  senderId: string;
  fromStaff: boolean;
  body: string;
  image: string | null;
}

export type ReaderSide = 'customer' | 'staff';

const MESSAGE_COLUMNS = `m.id::int AS id, m.from_staff AS "fromStaff", u."fullName" AS "senderName",
  m.body, m.image_data AS image, m.created_at AS "createdAt"`;

@Injectable()
export class SupportRepository {
  constructor(private readonly db: DataSource) {}

  async findByCustomer(customerId: string): Promise<string | null> {
    const rows = await this.db.query<{ id: string }[]>(
      `SELECT id FROM support_conversations WHERE customer_id = $1`,
      [customerId],
    );
    return rows[0]?.id ?? null;
  }

  async exists(conversationId: string): Promise<boolean> {
    const rows = await this.db.query<unknown[]>(
      `SELECT 1 FROM support_conversations WHERE id = $1`,
      [conversationId],
    );
    return rows.length > 0;
  }

  /** 100 tin mới nhất sau mốc `after`, theo thứ tự cũ → mới. */
  listMessages(conversationId: string, after: number): Promise<SupportMessageRow[]> {
    return this.db.query<SupportMessageRow[]>(
      `SELECT * FROM (
         SELECT ${MESSAGE_COLUMNS}
           FROM support_messages m
           LEFT JOIN users u ON u.id = m.sender_id
          WHERE m.conversation_id = $1 AND m.id > $2
          ORDER BY m.id DESC
          LIMIT 100
       ) latest
       ORDER BY id`,
      [conversationId, after],
    );
  }

  /** Tin của khách: tạo hội thoại nếu chưa có. */
  addCustomerMessage(customerId: string, message: NewMessage): Promise<SupportMessageRow> {
    return this.db.transaction(async (em) => {
      // Câu lệnh này khóa dòng hội thoại, nên id tin nhắn trong một hội thoại
      // luôn được commit theo thứ tự tăng dần (hỏi tin mới theo id không sót).
      const rows = await em.query<{ id: string }[]>(
        `INSERT INTO support_conversations (customer_id) VALUES ($1)
         ON CONFLICT (customer_id) DO UPDATE SET last_message_at = NOW()
         RETURNING id`,
        [customerId],
      );
      return this.insertMessage(em, rows[0].id, message);
    });
  }

  addStaffMessage(conversationId: string, message: NewMessage): Promise<SupportMessageRow> {
    return this.db.transaction(async (em) => {
      await em.query(
        `UPDATE support_conversations SET last_message_at = NOW() WHERE id = $1`,
        [conversationId],
      );
      return this.insertMessage(em, conversationId, message);
    });
  }

  async markRead(conversationId: string, side: ReaderSide, messageId: number): Promise<void> {
    const column = side === 'staff' ? 'staff_last_read_id' : 'customer_last_read_id';
    await this.db.query(
      `UPDATE support_conversations SET ${column} = GREATEST(${column}, $2) WHERE id = $1`,
      [conversationId, messageId],
    );
  }

  async countUnreadForCustomer(conversationId: string): Promise<number> {
    const rows = await this.db.query<{ unread: number }[]>(
      `SELECT COUNT(*)::int AS unread
         FROM support_conversations c
         JOIN support_messages m ON m.conversation_id = c.id
        WHERE c.id = $1 AND m.from_staff AND m.id > c.customer_last_read_id`,
      [conversationId],
    );
    return rows[0].unread;
  }

  listConversations(): Promise<SupportConversationRow[]> {
    return this.db.query<SupportConversationRow[]>(
      `SELECT c.id,
              u."fullName" AS "customerName",
              u.email AS "customerEmail",
              c.last_message_at AS "lastMessageAt",
              COALESCE((
                SELECT CASE WHEN m.body <> '' THEN m.body ELSE '[Hình ảnh]' END
                  FROM support_messages m
                 WHERE m.conversation_id = c.id
                 ORDER BY m.id DESC
                 LIMIT 1
              ), '') AS "lastMessage",
              (
                SELECT COUNT(*)::int
                  FROM support_messages m
                 WHERE m.conversation_id = c.id
                   AND NOT m.from_staff
                   AND m.id > c.staff_last_read_id
              ) AS unread
         FROM support_conversations c
         JOIN users u ON u.id = c.customer_id
        ORDER BY c.last_message_at DESC
        LIMIT 100`,
    );
  }

  private async insertMessage(
    em: EntityManager,
    conversationId: string,
    { senderId, fromStaff, body, image }: NewMessage,
  ): Promise<SupportMessageRow> {
    const rows = await em.query<SupportMessageRow[]>(
      `WITH m AS (
         INSERT INTO support_messages (conversation_id, sender_id, from_staff, body, image_data)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *
       )
       SELECT ${MESSAGE_COLUMNS} FROM m LEFT JOIN users u ON u.id = m.sender_id`,
      [conversationId, senderId, fromStaff, body, image],
    );
    return rows[0];
  }
}

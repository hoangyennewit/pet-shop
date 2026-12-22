import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { CustomerDto, Paginated } from '@pet-shop/shared';
import { forbidden, notFound } from '../../common/errors.js';
import { escapeLike, paginated } from '../../common/utils/pagination.js';

interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'customer' | 'admin';
  emailVerified: boolean;
  active: boolean;
  createdAt: Date;
  orderCount: string;
  totalSpent: string;
  lastOrderAt: Date | null;
}

const SELECT = `
  SELECT u."id", u."email", u."fullName", u."phone", u."role", u."emailVerified", u."active", u."createdAt",
         COALESCE(s."orderCount", 0) AS "orderCount", COALESCE(s."totalSpent", 0) AS "totalSpent", s."lastOrderAt"
  FROM "users" u
  LEFT JOIN (
    SELECT "userId", COUNT(*) AS "orderCount",
           SUM("total") FILTER (WHERE "status" <> 'cancelled') AS "totalSpent",
           MAX("createdAt") AS "lastOrderAt"
    FROM "orders" GROUP BY "userId"
  ) s ON s."userId" = u."id"`;

@Injectable()
export class CustomerService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async list(q: string | undefined, page: number, pageSize: number): Promise<Paginated<CustomerDto>> {
    const params: unknown[] = [];
    let where = `WHERE u."role" = 'customer'`;
    if (q) {
      params.push(`%${escapeLike(q)}%`);
      where += ` AND (u."fullName" ILIKE $1 OR u."email" ILIKE $1 OR COALESCE(u."phone", '') ILIKE $1)`;
    }
    const [{ count }] = await this.ds.query<{ count: string }[]>(`SELECT COUNT(*) AS count FROM "users" u ${where}`, params);
    const rows = await this.ds.query<CustomerRow[]>(
      `${SELECT} ${where} ORDER BY u."createdAt" DESC, u."id" LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, (page - 1) * pageSize],
    );
    return paginated(rows.map(toDto), Number(count), page, pageSize);
  }

  async get(id: string): Promise<CustomerDto> {
    const rows = await this.ds.query<CustomerRow[]>(`${SELECT} WHERE u."id" = $1 AND u."role" = 'customer'`, [id]);
    if (!rows[0]) throw notFound('CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng');
    return toDto(rows[0]);
  }

  /** Khóa/mở khóa khách hàng; khóa thì thu hồi mọi refresh token. Không đụng tới tài khoản admin. */
  async setActive(actorId: string, id: string, active: boolean): Promise<CustomerDto> {
    const rows = await this.ds.query<{ id: string; role: string }[]>(`SELECT "id", "role" FROM "users" WHERE "id" = $1`, [id]);
    const target = rows[0];
    if (!target) throw notFound('CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng');
    if (target.id === actorId || target.role !== 'customer') {
      throw forbidden('CANNOT_MODIFY_ADMIN', 'Không thể khóa tài khoản của chính bạn hoặc của quản trị viên khác');
    }
    await this.ds.transaction(async (m) => {
      await m.query(`UPDATE "users" SET "active" = $2, "updatedAt" = now() WHERE "id" = $1`, [id, active]);
      if (!active) {
        await m.query(`UPDATE "refresh_tokens" SET "revokedAt" = now() WHERE "userId" = $1 AND "revokedAt" IS NULL`, [id]);
        await m.query(`UPDATE user_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [id]);
      }
    });
    return this.get(id);
  }

}

const toDto = (r: CustomerRow): CustomerDto => ({
  id: r.id,
  email: r.email,
  fullName: r.fullName,
  phone: r.phone,
  role: r.role,
  emailVerified: r.emailVerified,
  createdAt: new Date(r.createdAt).toISOString(),
  active: r.active,
  orderCount: Number(r.orderCount),
  totalSpent: Number(r.totalSpent),
  lastOrderAt: r.lastOrderAt ? new Date(r.lastOrderAt).toISOString() : null,
});

import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { UserAddressRow } from './interfaces/user-address-row.interface.js';
import { UpsertDefaultAddressDto } from './dto/upsert-default-address.dto.js';

@Injectable()
export class UserAddressRepository {
    async findDefault(em: EntityManager, userId: string) {
        const rows = await em.query<UserAddressRow[]>(
        `SELECT id, recipient_name AS "recipientName", phone, province, district, ward, street
            FROM user_addresses
            WHERE user_id = $1 AND is_default = TRUE
            ORDER BY updated_at DESC LIMIT 1`,
        [userId],
        );
        return rows[0] ?? null;
    }

    /** Khóa dòng địa chỉ mặc định hiện có (nếu có) để hai request không tạo trùng. */
    async lockDefaultId(em: EntityManager, userId: string) {
        const rows = await em.query<{ id: string }[]>(
        `SELECT id FROM user_addresses WHERE user_id = $1 AND is_default = TRUE FOR UPDATE`,
        [userId],
        );
        return rows[0]?.id ?? null;
    }

    async updateAddress(em: EntityManager, id: string, dto: UpsertDefaultAddressDto) {
        await em.query(
        `UPDATE user_addresses
            SET recipient_name = $2, phone = $3, province = $4, district = $5, ward = $6,
                street = $7, updated_at = NOW()
            WHERE id = $1`,
        [id, dto.recipientName, dto.phone, dto.province ?? '', dto.district ?? '', dto.ward ?? '', dto.address],
        );
    }

    async insertDefault(em: EntityManager, userId: string, dto: UpsertDefaultAddressDto) {
        await em.query(
        `INSERT INTO user_addresses
            (user_id, recipient_name, phone, province, district, ward, street, is_default)
        VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)`,
        [userId, dto.recipientName, dto.phone, dto.province ?? '', dto.district ?? '', dto.ward ?? '', dto.address],
        );
    }
}

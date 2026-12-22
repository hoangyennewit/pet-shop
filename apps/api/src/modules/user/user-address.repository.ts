import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { UserAddressRow } from './interfaces/user-address-row.interface.js';
import { UpsertDefaultAddressDto } from './dto/upsert-default-address.dto.js';

@Injectable()
export class UserAddressRepository {
    async findDefault(em: EntityManager, userId: string) {
        const rows = await em.query<UserAddressRow[]>(
        `SELECT id, name AS "recipientName", phone, province, district, ward, CASE WHEN street = '' THEN address ELSE street END AS street
            FROM addresses
            WHERE "userId" = $1 AND "isDefault" = TRUE
            ORDER BY "createdAt" DESC LIMIT 1`,
        [userId],
        );
        return rows[0] ?? null;
    }

    /** Khóa dòng địa chỉ mặc định hiện có (nếu có) để hai request không tạo trùng. */
    async lockDefaultId(em: EntityManager, userId: string) {
        const rows = await em.query<{ id: string }[]>(
        `SELECT id FROM addresses WHERE "userId" = $1 AND "isDefault" = TRUE FOR UPDATE`,
        [userId],
        );
        return rows[0]?.id ?? null;
    }

    async updateAddress(em: EntityManager, id: string, dto: UpsertDefaultAddressDto) {
        await em.query(
        `UPDATE addresses
            SET name = $2, phone = $3, province = $4, district = $5, ward = $6,
                street = $7, address = concat_ws(', ', $7, NULLIF($6, ''), NULLIF($5, ''), NULLIF($4, '')), lat = NULL, lng = NULL
            WHERE id = $1`,
        [id, dto.recipientName, dto.phone, dto.province ?? '', dto.district ?? '', dto.ward ?? '', dto.address],
        );
    }

    async insertDefault(em: EntityManager, userId: string, dto: UpsertDefaultAddressDto) {
        await em.query(
        `INSERT INTO addresses
            ("userId", name, phone, province, district, ward, street, address, "isDefault")
        VALUES ($1, $2, $3, $4, $5, $6, $7, concat_ws(', ', $7, NULLIF($6, ''), NULLIF($5, ''), NULLIF($4, '')), TRUE)`,
        [userId, dto.recipientName, dto.phone, dto.province ?? '', dto.district ?? '', dto.ward ?? '', dto.address],
        );
    }
}
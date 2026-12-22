import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UpsertDefaultAddressDto } from './dto/upsert-default-address.dto.js';
import { UserAddress } from './interfaces/user-address.interface.js';
import { UserAddressRepository } from './user-address.repository.js';
import { toUserAddress } from './user-address.util.js';

@Injectable()
export class UserAddressService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly repo: UserAddressRepository,
  ) {}

  /** Có địa chỉ mặc định thì cập nhật, chưa có thì tạo mới. */
  upsertDefault(userId: string, dto: UpsertDefaultAddressDto): Promise<UserAddress> {
    return this.dataSource.transaction(async (em) => {
      await em.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
      const existingId = await this.repo.lockDefaultId(em, userId);
      if (existingId) await this.repo.updateAddress(em, existingId, dto);
      else await this.repo.insertDefault(em, userId, dto);

      const saved = await this.repo.findDefault(em, userId);
      return toUserAddress(saved!);
    });
  }
}
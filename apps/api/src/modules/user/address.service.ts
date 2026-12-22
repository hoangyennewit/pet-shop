import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MAX_ADDRESSES, type AddressDto, type AddressParsed, type UpdateAddressInput } from '@pet-shop/shared';
import { badRequest, notFound } from '../../common/errors.js';
import { Address } from '../../database/entities.js';

export const toAddressDto = (a: Address): AddressDto => ({
  id: a.id,
  label: a.label,
  name: a.name,
  phone: a.phone,
  address: a.address,
  lat: a.lat,
  lng: a.lng,
  isDefault: a.isDefault,
});

@Injectable()
export class AddressService {
  constructor(
    @InjectRepository(Address) private readonly repo: Repository<Address>,
    @InjectDataSource() private readonly ds: DataSource,
  ) {}

  async list(userId: string): Promise<AddressDto[]> {
    const rows = await this.repo.find({ where: { userId }, order: { isDefault: 'DESC', createdAt: 'DESC' } });
    return rows.map(toAddressDto);
  }

  /** Địa chỉ đầu tiên luôn là mặc định; đặt mặc định mới sẽ bỏ mặc định cũ (trong một transaction). */
  async create(userId: string, input: AddressParsed): Promise<AddressDto> {
    return this.ds.transaction(async (em) => {
      await em.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
      const repo = em.getRepository(Address);
      // Khóa các dòng của người dùng để hai request song song không vượt quá giới hạn.
      const existing = await repo.find({ where: { userId }, lock: { mode: 'pessimistic_write' } });
      if (existing.length >= MAX_ADDRESSES) {
        throw badRequest('ADDRESS_LIMIT', `Chỉ lưu tối đa ${MAX_ADDRESSES} địa chỉ`);
      }
      const makeDefault = input.isDefault === true || existing.length === 0;
      if (makeDefault) await repo.update({ userId, isDefault: true }, { isDefault: false });
      const saved = await repo.save(
        repo.create({
          userId,
          label: input.label,
          name: input.name,
          phone: input.phone,
          address: input.address,
          lat: input.lat ?? null,
          lng: input.lng ?? null,
          isDefault: makeDefault,
        }),
      );
      return toAddressDto(saved);
    });
  }

  async update(userId: string, id: string, input: UpdateAddressInput): Promise<AddressDto> {
    return this.ds.transaction(async (em) => {
      await em.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
      const repo = em.getRepository(Address);
      const addr = await repo.findOne({ where: { id, userId }, lock: { mode: 'pessimistic_write' } });
      if (!addr) throw notFound('ADDRESS_NOT_FOUND', 'Không tìm thấy địa chỉ');
      if (input.label !== undefined) addr.label = input.label;
      if (input.name !== undefined) addr.name = input.name;
      if (input.phone !== undefined) addr.phone = input.phone;
      if (input.address !== undefined) {
        addr.address = input.address;
        addr.street = ''; addr.province = ''; addr.district = ''; addr.ward = '';
      }
      if (input.lat !== undefined) addr.lat = input.lat;
      if (input.lng !== undefined) addr.lng = input.lng;
      if (input.isDefault === true && !addr.isDefault) {
        await repo.update({ userId, isDefault: true }, { isDefault: false });
        addr.isDefault = true;
      }
      // Không cho bỏ mặc định trực tiếp: phải chọn địa chỉ khác làm mặc định.
      return toAddressDto(await repo.save(addr));
    });
  }

  async setDefault(userId: string, id: string): Promise<AddressDto> {
    return this.update(userId, id, { isDefault: true });
  }

  /** Xóa địa chỉ mặc định thì địa chỉ mới nhất còn lại được thăng làm mặc định. */
  async remove(userId: string, id: string): Promise<void> {
    await this.ds.transaction(async (em) => {
      await em.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
      const repo = em.getRepository(Address);
      const addr = await repo.findOne({ where: { id, userId }, lock: { mode: 'pessimistic_write' } });
      if (!addr) throw notFound('ADDRESS_NOT_FOUND', 'Không tìm thấy địa chỉ');
      await repo.delete({ id });
      if (addr.isDefault) {
        const next = await repo.findOne({ where: { userId }, order: { createdAt: 'DESC' } });
        if (next) await repo.update({ id: next.id }, { isDefault: true });
      }
    });
  }
}
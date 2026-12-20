import { UserAddress } from './interfaces/user-address.interface.js';
import { UserAddressRow } from './interfaces/user-address-row.interface.js';

export function toUserAddress(row: UserAddressRow): UserAddress {
  return {
    ...row,
    address: [row.street, row.ward, row.district, row.province].filter(Boolean).join(', '),
  };
}
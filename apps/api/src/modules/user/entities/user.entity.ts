// One TypeORM class for users. Preserve legacy import names with canonical lowercase roles.
export { User } from '../../../database/entities.js';
export const Role = { CUSTOMER: 'customer', STAFF: 'staff', ADMIN: 'admin' } as const;
export type Role = (typeof Role)[keyof typeof Role];
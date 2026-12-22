export { Order } from '../../../database/entities.js';

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  address: string;
}
import { CheckoutItemRow } from './checkout-item-row.interface.js';

export interface CheckoutItem extends CheckoutItemRow {
  lineTotal: number;
}

export type InventoryLogType = 'RESERVE' | 'RELEASE' | 'DEDUCT';

export interface InventoryLogEntry {
  variantId: string;
  actorId: string;
  type: InventoryLogType;
  change: number;
  orderId: string;
  note: string;
}
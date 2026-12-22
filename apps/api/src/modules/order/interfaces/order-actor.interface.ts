export type OrderActorRole = 'customer' | 'staff' | 'admin';

export interface OrderActor {
  id: string;
  role: OrderActorRole;
}
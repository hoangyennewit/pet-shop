export type OrderActorRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export interface OrderActor {
  id: string;
  role: OrderActorRole;
}
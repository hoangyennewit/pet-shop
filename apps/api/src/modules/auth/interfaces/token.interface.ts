export interface TokenUser {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'STAFF' | 'ADMIN';
}

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}
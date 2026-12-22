export interface TokenUser {
  id: string;
  email: string;
  role: 'customer' | 'staff' | 'admin';
}

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}
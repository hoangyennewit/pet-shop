'use client';

import { useAuth } from '@/context/AuthContext';

export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export interface HeaderUser {
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
}

export interface HeaderSession {
  user: HeaderUser | null;
  loading: boolean;
  logout: () => Promise<void>;
}

export function useHeaderSession(): HeaderSession {
  const { user, hydrated, logout } = useAuth();

  return {
    user: user ? { fullName: user.fullName, role: user.role } : null,
    loading: !hydrated,
    logout: async () => logout(),
  };
}

export function useCartCount(): number {
  // TODO: return useCart().items.reduce((sum, item) => sum + item.quantity, 0);
  return 0;
}
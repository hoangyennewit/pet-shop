import type { AddressForm, CheckoutData, CreateOrderInput, CreateOrderResult } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? 'Có lỗi xảy ra, vui lòng thử lại');
  }
  return res.json() as Promise<T>;
}

export const getCheckoutData = () => request<CheckoutData>('/checkout');

export const saveDefaultAddress = (a: AddressForm) =>
  request<void>('/users/me/addresses/default', { method: 'PUT', body: JSON.stringify(a) });

export const createOrder = (input: CreateOrderInput) =>
  request<CreateOrderResult>('/orders', { method: 'POST', body: JSON.stringify(input) });
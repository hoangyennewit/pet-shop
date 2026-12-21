'use client';

import { useEffect, useRef, useState } from 'react';
import { getCheckoutData } from '../api';
import type { CheckoutData } from '../types';

export function useCheckoutData(syncCart?: () => Promise<number>) {
  const [data, setData] = useState<CheckoutData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initialSyncCart = useRef(syncCart);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await initialSyncCart.current?.();
        const checkoutData = await getCheckoutData();
        if (!cancelled) setData(checkoutData);
      } catch (error) {
        if (!cancelled) {
          setError(error instanceof Error ? error.message : 'Không thể tải giỏ hàng.');
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialSyncCart]);

  return { data, error };
}
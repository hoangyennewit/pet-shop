'use client';

import { useEffect, useRef, useState } from 'react';
import { getCheckoutData } from '../api';
import type { CheckoutData } from '../types';

export function useCheckoutData(
  syncCart: () => Promise<number>,
  enabled: boolean,
) {
  const [data, setData] = useState<CheckoutData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    if (!enabled || loaded.current) return;
    let cancelled = false;
    const load = async () => {
      try {
        await syncCart();
        const checkoutData = await getCheckoutData();
        if (!cancelled) {
          loaded.current = true;
          setData(checkoutData);
        }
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
  }, [enabled, syncCart]);

  return { data, error };
}
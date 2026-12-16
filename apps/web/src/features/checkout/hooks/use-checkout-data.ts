'use client';

import { useEffect, useState } from 'react';
import { getCheckoutData } from '../api';
import type { CheckoutData } from '../types';

export function useCheckoutData() {
  const [data, setData] = useState<CheckoutData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCheckoutData()
      .then((d) => !cancelled && setData(d))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, error };
}
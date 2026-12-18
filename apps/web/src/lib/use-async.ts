"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type State<T> = { key: string; data?: T; error?: unknown };

/**
 * Gọi hàm bất đồng bộ mỗi khi `key` đổi. Giữ dữ liệu cũ trong lúc tải lại.
 * `silentReload` làm mới ngầm (polling) không bật cờ loading.
 */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, key: string) {
  const [state, setState] = useState<State<T>>({ key: "" });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  const fullKey = `${key}#${tick}`;
  const keyRef = useRef(fullKey);

  useEffect(() => {
    fnRef.current = fn;
    keyRef.current = fullKey;
  });

  useEffect(() => {
    const ac = new AbortController();
    fnRef.current(ac.signal).then(
      (data) => !ac.signal.aborted && setState({ key: fullKey, data }),
      (error) => !ac.signal.aborted && setState((s) => ({ key: fullKey, data: s.data, error })),
    );
    return () => ac.abort();
  }, [fullKey]);

  const silentReload = useCallback(async () => {
    const k = keyRef.current;
    try {
      const data = await fnRef.current(new AbortController().signal);
      if (keyRef.current === k) setState({ key: k, data });
    } catch {
      /* giữ dữ liệu cũ khi polling lỗi */
    }
  }, []);

  const current = state.key === fullKey;
  return {
    data: state.data,
    error: current ? state.error : undefined,
    loading: !current,
    reload: useCallback(() => setTick((t) => t + 1), []),
    silentReload,
    setData: useCallback((data: T) => setState((s) => ({ ...s, data })), []),
  };
}

/** Gọi `fn` định kỳ khi `active` và tab đang hiển thị. */
export function usePolling(fn: () => void, intervalMs: number, active: boolean) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") ref.current();
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, active]);
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportMessage, SupportThread } from './api';

const EMPTY: SupportMessage[] = [];

function merge(current: SupportMessage[], incoming: SupportMessage[]) {
  if (incoming.length === 0) return current;
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

/**
 * Hỏi tin mới định kỳ cho một hội thoại. `key` = null thì không hỏi.
 * `load` phải ổn định giữa các lần render (dùng useCallback hoặc hàm cố định).
 */
export function useThread(
  key: string | null,
  load: (after: number) => Promise<SupportThread>,
  intervalMs = 3000,
) {
  const [state, setState] = useState({ key, messages: EMPTY, unread: 0, error: '' });
  // Mốc chỉ tăng theo kết quả hỏi tin, không theo tin vừa gửi, để không sót tin đến xen giữa.
  const cursor = useRef({ key, after: 0 });

  const append = useCallback(
    (message: SupportMessage) => {
      setState((prev) => ({
        key,
        messages: merge(prev.key === key ? prev.messages : EMPTY, [message]),
        unread: prev.key === key ? prev.unread : 0,
        error: '',
      }));
    },
    [key],
  );

  useEffect(() => {
    if (!key) {
      // Đăng xuất: quên mốc để lần đăng nhập sau tải lại từ đầu
      cursor.current = { key, after: 0 };
      return;
    }
    if (cursor.current.key !== key) cursor.current = { key, after: 0 };
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const thread = await load(cursor.current.after);
        if (stopped) return;
        cursor.current.after = thread.messages.at(-1)?.id ?? cursor.current.after;
        setState((prev) => ({
          key,
          messages: merge(prev.key === key ? prev.messages : EMPTY, thread.messages),
          unread: thread.unread ?? 0,
          error: '',
        }));
      } catch (error) {
        if (stopped) return;
        const message = error instanceof Error ? error.message : 'Mất kết nối';
        setState((prev) => ({
          key,
          messages: prev.key === key ? prev.messages : EMPTY,
          unread: 0,
          error: message,
        }));
      }
      timer = setTimeout(poll, intervalMs);
    };
    void poll();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [key, load, intervalMs]);

  const current = key !== null && state.key === key;
  return {
    messages: current ? state.messages : EMPTY,
    unread: current ? state.unread : 0,
    error: current ? state.error : '',
    append,
  };
}

"use client";

import type { NotificationDto } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { notificationApi } from "@/lib/api/endpoints";
import { useDismiss } from "@/lib/use-dismiss";
import { useAsync, usePolling } from "@/lib/use-async";
import { useAuth } from "@/features/auth/AuthProvider";
import { NotificationList, notificationHref } from "./NotificationList";

export function NotificationBell() {
  const { status } = useAuth();
  return status === "authed" ? <BellInner /> : null;
}

function BellInner() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const unread = useAsync((signal) => notificationApi.unreadCount({ signal }), "unread");
  usePolling(unread.silentReload, 15_000, true);
  useDismiss(wrap, open, () => setOpen(false));
  const count = unread.data?.count ?? 0;

  return (
    <div className="relative" ref={wrap}>
      <button
        type="button"
        aria-label={count > 0 ? `Thông báo, ${count} chưa đọc` : "Thông báo"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-9 items-center justify-center rounded-full hover:bg-brand-tint"
      >
        <span aria-hidden="true">🔔</span>
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <Panel
          onChanged={unread.silentReload}
          onOpenItem={(n) => {
            setOpen(false);
            const href = notificationHref(n, user?.role);
            if (href) router.push(href);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function Panel({ onChanged, onOpenItem, onClose }: { onChanged: () => void; onOpenItem: (n: NotificationDto) => void; onClose: () => void }) {
  const list = useAsync((signal) => notificationApi.list({ page: 1, pageSize: 10 }, { signal }), "panel");
  const items = list.data?.items;

  async function markRead(n: NotificationDto) {
    if (!n.read) {
      if (list.data) list.setData({ ...list.data, items: list.data.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
      await notificationApi.read(n.id).catch(() => undefined);
      onChanged();
    }
  }
  async function markAll() {
    if (list.data) list.setData({ ...list.data, items: list.data.items.map((x) => ({ ...x, read: true })) });
    await notificationApi.readAll().catch(() => undefined);
    onChanged();
  }

  return (
    <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-bold">Thông báo</span>
        <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={markAll}>
          Đánh dấu tất cả đã đọc
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {list.loading && !items && (
          <div className="flex justify-center py-8">
            <Spinner label="Đang tải thông báo" />
          </div>
        )}
        {list.error !== undefined && !items && <p className="px-4 py-6 text-center text-sm text-red-600">Không tải được thông báo.</p>}
        {items && items.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">Chưa có thông báo nào.</p>}
        {items && items.length > 0 && (
          <NotificationList
            items={items}
            compact
            onOpen={async (n) => {
              await markRead(n);
              onOpenItem(n);
            }}
          />
        )}
      </div>
      <Link href="/account/notifications" onClick={onClose} className="block border-t px-4 py-2.5 text-center text-xs font-semibold text-brand hover:bg-brand-cream">
        Xem tất cả
      </Link>
    </div>
  );
}

"use client";

import type { SupportConversationDto } from "@pet-shop/shared";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { staffSupportApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { useAsync, usePolling } from "@/lib/use-async";
import { Thread } from "./Thread";

export function StaffInbox() {
  const { data, error, silentReload } = useAsync(() => staffSupportApi.conversations(), "conversations");
  usePolling(silentReload, 5000, true);
  const [selected, setSelected] = useState<SupportConversationDto | null>(null);

  return (
    <div className="mx-auto flex h-[calc(100dvh-160px)] max-w-[1100px] gap-4 px-4 py-4">
      <aside className={`w-full overflow-y-auto rounded-2xl border border-neutral-200 md:block md:w-80 md:shrink-0 ${selected ? "hidden" : ""}`}>
        <h1 className="border-b p-3 font-bold">Khách cần tư vấn</h1>
        {error !== undefined && <Alert>{errorMessage(error)}</Alert>}
        {data?.length === 0 && <p className="p-3 text-sm text-neutral-500">Chưa có khách nào nhắn tin.</p>}
        {data?.map((c) => (
          <button key={c.id} type="button" onClick={() => setSelected(c)} className={`flex w-full items-center gap-2 border-b px-3 py-2 text-left hover:bg-brand-cream ${c.id === selected?.id ? "bg-brand-tint" : ""}`}>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{c.customerName}</span>
              <span className="block truncate text-xs text-neutral-500">{c.lastMessage}</span>
            </span>
            {c.unread > 0 && c.id !== selected?.id && <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{c.unread}</span>}
          </button>
        ))}
      </aside>
      <section className={`min-w-0 flex-1 flex-col rounded-2xl border border-neutral-200 md:flex ${selected ? "flex" : "hidden"}`}>
        {selected ? (
          <>
            <header className="flex items-center gap-3 border-b p-3 text-sm">
              <button type="button" onClick={() => setSelected(null)} className="font-semibold text-brand md:hidden">← Danh sách</button>
              <span className="truncate font-bold">{selected.customerName}</span>
              <span className="truncate text-xs text-neutral-500">{selected.customerEmail}</span>
            </header>
            <Thread
              key={selected.id}
              staff
              load={(after) => staffSupportApi.thread(selected.id, after)}
              send={(m) => staffSupportApi.send(selected.id, m)}
              markRead={(id) => staffSupportApi.markRead(selected.id, id)}
            />
          </>
        ) : (
          <p className="m-auto text-sm text-neutral-500">Chọn một khách hàng để bắt đầu tư vấn.</p>
        )}
      </section>
    </div>
  );
}

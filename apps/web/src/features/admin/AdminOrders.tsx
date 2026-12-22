"use client";

import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@pet-shop/shared";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { ProductImage } from "@/components/ui/ProductImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/features/order/status";
import { orderDeskApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";
import { AdminOrderDetail } from "./AdminOrderDetail";
import { useDebounced } from "./useDebounced";

export function AdminOrders({ initialId, scope = "admin" }: { initialId: string | null; scope?: "admin" | "staff" }) {
  const desk = orderDeskApi(scope);
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [input, setInput] = useState("");
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState<string | null>(initialId);
  const q = useDebounced(input.trim());
  const { data, error, loading, reload, silentReload } = useAsync(
    (signal) => desk.orders({ status: status || undefined, q, page, pageSize: 8 }, { signal }),
    `${status}:${q}:${page}`,
  );
  usePolling(silentReload, 30_000, true);
  const selectedId = chosen ?? data?.items[0]?.id ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Quản lý đơn hàng</h1>
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Trạng thái" hideLabel value={status} onChange={(e) => { setStatus(e.target.value as "" | OrderStatus); setPage(1); }}>
            <option value="">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>
            ))}
          </Select>
          <Button onClick={reload}>↻ Làm mới</Button>
        </div>
      </div>
      <div>
        <label htmlFor="order-search" className="sr-only">Tìm đơn hàng</label>
        <input
          id="order-search"
          type="search"
          value={input}
          onChange={(e) => { setInput(e.target.value); setPage(1); }}
          placeholder="Tìm mã đơn, tên khách hàng, số điện thoại..."
          className="w-full max-w-xl rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand"
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section aria-label="Danh sách đơn hàng" className="rounded-2xl border border-neutral-200 bg-white p-3">
          <h2 className="px-2 py-2 font-bold">Danh sách đơn hàng{data ? ` (${data.total})` : ""}</h2>
          {error !== undefined && !data && <Alert>{errorMessage(error)}</Alert>}
          {!data && error === undefined && <PageSpinner />}
          {data && data.items.length === 0 && <EmptyState icon="📭" title="Không có đơn hàng" />}
          {data && data.items.length > 0 && (
            <ul className={`space-y-2 ${loading ? "opacity-60" : ""}`}>
              {data.items.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => setChosen(o.id)}
                    aria-current={o.id === selectedId}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${o.id === selectedId ? "border-brand bg-brand-tint/50" : "border-neutral-200 hover:bg-brand-cream"}`}
                  >
                    <ProductImage src={o.firstItem.image ?? undefined} emoji={o.firstItem.emoji} alt="" className="size-10 shrink-0 rounded-lg [&_span]:text-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{o.code}</span>
                      <span className="block truncate text-xs text-neutral-500">{o.customer?.fullName} · {formatDate(o.createdAt)}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <StatusBadge status={o.status} pill />
                      <span className="text-sm font-bold text-brand">{formatVND(o.total)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {data && <div className="mt-3"><Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} /></div>}
        </section>

        <section aria-label="Chi tiết đơn hàng" className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          {selectedId ? <AdminOrderDetail scope={scope} key={selectedId} id={selectedId} onChanged={silentReload} /> : <EmptyState icon="🧾" title="Chọn một đơn hàng để xem chi tiết" />}
        </section>
      </div>
    </div>
  );
}

"use client";

import type { OrderStatus } from "@pet-shop/shared";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { ProductImage } from "@/components/ui/ProductImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { orderApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";
import { StatusBadge, STATUS_TABS } from "../status";

export function OrderList() {
  const [tab, setTab] = useState<"all" | OrderStatus>("all");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload, silentReload } = useAsync(
    (signal) => orderApi.list({ status: tab === "all" ? undefined : tab, page, pageSize: 8 }, { signal }),
    `${tab}:${page}`,
  );
  usePolling(silentReload, 30_000, true);

  return (
    <div>
      <div role="tablist" aria-label="Lọc theo trạng thái" className="flex flex-wrap border-b border-neutral-200">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              setPage(1);
            }}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm ${tab === t.key ? "border-brand font-semibold text-brand" : "border-transparent text-neutral-600 hover:text-brand"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error !== undefined && !data && (
        <div className="py-8">
          <Alert>{errorMessage(error)}</Alert>
          <Button className="mt-4" onClick={reload}>Thử lại</Button>
        </div>
      )}
      {loading && !data && <PageSpinner label="Đang tải đơn hàng..." />}
      {data && data.items.length === 0 && (
        <EmptyState icon="📦" title="Chưa có đơn hàng nào" action={<ButtonLink href="/shop">Mua sắm ngay</ButtonLink>} />
      )}

      {data && data.items.length > 0 && (
        <>
          <ul className={`divide-y divide-neutral-200 ${loading ? "opacity-60" : ""}`}>
            {data.items.map((o) => (
              <li key={o.id} className="py-4">
                <div className="flex items-center justify-between text-sm">
                  <p>
                    <span className="font-semibold">Đơn hàng {formatDate(o.createdAt)}</span>
                    <span className="ml-2 text-neutral-400">{o.code}</span>
                  </p>
                  <StatusBadge status={o.status} />
                </div>
                <div className="mt-3 flex items-start gap-4 border-t border-neutral-200 pt-3">
                  <ProductImage src={o.firstItem.image ?? undefined} emoji={o.firstItem.emoji} alt={o.firstItem.productName} className="size-16 shrink-0 rounded-md [&_span]:text-3xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{o.firstItem.productName}</p>
                    <p className="text-xs text-neutral-500">x {o.firstItem.quantity} · {formatVND(o.firstItem.unitPrice)}</p>
                    {o.itemCount > 1 && <p className="text-xs text-neutral-400">+ {o.itemCount - 1} sản phẩm khác</p>}
                    <ButtonLink href={`/account/orders/${o.id}`} variant="outline" size="sm" className="mt-2">
                      Xem chi tiết
                    </ButtonLink>
                  </div>
                  <p className="text-right text-sm">
                    Thành tiền
                    <span className="block text-base font-bold text-blue-700">{formatVND(o.total)}</span>
                  </p>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  {o.status === "shipping" && (
                    <Link href={`/account/orders/${o.id}#theo-doi`} className="rounded-full border border-brand px-4 py-1.5 text-sm font-semibold text-brand hover:bg-brand-tint">
                      Theo dõi đơn
                    </Link>
                  )}
                  {(o.status === "delivered" || o.status === "cancelled") && (
                    <Link href={`/products/${o.firstItem.productSlug}`} className="rounded-full bg-brand px-8 py-1.5 text-sm font-semibold text-white hover:bg-[#e06000]">
                      Mua lại
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}

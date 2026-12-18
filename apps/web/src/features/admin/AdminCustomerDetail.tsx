"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/features/order/status";
import { adminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatVND } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { ActiveBadge, CustomerStatusButton } from "./CustomerStatusButton";

export function AdminCustomerDetail({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const cust = useAsync((signal) => adminApi.customer(id, { signal }), id);
  const orders = useAsync((signal) => adminApi.customerOrders(id, { page, pageSize: 8 }, { signal }), `${id}:${page}`);
  const c = cust.data;

  if (cust.error !== undefined && !c) return <Alert>{errorMessage(cust.error)}</Alert>;
  if (!c) return <PageSpinner />;

  return (
    <div className="space-y-5">
      <Link href="/admin/customers" className="text-sm font-semibold text-brand hover:underline">← Quản lý khách hàng</Link>
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <div>
          <h1 className="text-2xl font-bold">{c.fullName}</h1>
          <p className="text-sm text-neutral-600">{c.email} · {c.phone ?? "Chưa có số điện thoại"}</p>
          <p className="mt-1 text-xs text-neutral-500">Đăng ký {formatDate(c.createdAt)} · {c.emailVerified ? "Đã xác thực email" : "Chưa xác thực email"}</p>
        </div>
        <div className="flex items-center gap-3">
          <ActiveBadge active={c.active} />
          <CustomerStatusButton customer={c} onChanged={(u) => cust.setData({ ...c, ...u })} />
        </div>
        <dl className="grid w-full grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl bg-brand-cream p-3"><dt className="text-xs text-neutral-500">Số đơn</dt><dd className="text-lg font-bold">{c.orderCount}</dd></div>
          <div className="rounded-xl bg-brand-cream p-3"><dt className="text-xs text-neutral-500">Tổng chi tiêu</dt><dd className="text-lg font-bold">{formatVND(c.totalSpent)}</dd></div>
          <div className="rounded-xl bg-brand-cream p-3"><dt className="text-xs text-neutral-500">Đơn gần nhất</dt><dd className="text-lg font-bold">{c.lastOrderAt ? formatDate(c.lastOrderAt) : "—"}</dd></div>
        </dl>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 font-bold">Đơn hàng của khách</h2>
        {orders.error !== undefined && !orders.data && <Alert>{errorMessage(orders.error)}</Alert>}
        {!orders.data && orders.error === undefined && <PageSpinner />}
        {orders.data && orders.data.items.length === 0 && <EmptyState icon="📦" title="Khách chưa có đơn hàng" />}
        {orders.data && orders.data.items.length > 0 && (
          <>
            <ul className="divide-y">
              {orders.data.items.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?id=${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-brand-cream">
                    <span><strong>{o.code}</strong> <span className="text-neutral-500">· {formatDate(o.createdAt)} · {o.itemCount} sản phẩm</span></span>
                    <span className="flex items-center gap-3"><StatusBadge status={o.status} pill /><strong>{formatVND(o.total)}</strong></span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4"><Pagination page={orders.data.page} totalPages={orders.data.totalPages} onChange={setPage} /></div>
          </>
        )}
      </section>
    </div>
  );
}

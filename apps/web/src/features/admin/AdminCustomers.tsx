"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { adminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatVND } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { ActiveBadge, CustomerStatusButton } from "./CustomerStatusButton";
import { useDebounced } from "./useDebounced";

export function AdminCustomers() {
  const [input, setInput] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(input.trim());
  const { data, error, loading, reload, setData } = useAsync((signal) => adminApi.customers({ q, page, pageSize: 10 }, { signal }), `${q}:${page}`);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Quản lý khách hàng</h1>
        <p className="text-sm text-neutral-500">Theo dõi và quản lý thông tin khách hàng</p>
      </div>
      <div className="rounded-2xl border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="cust-search" className="sr-only">Tìm khách hàng</label>
          <input
            id="cust-search"
            type="search"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên, email, số điện thoại..."
            className="min-w-64 flex-1 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-brand"
          />
          <Button variant="outline" onClick={reload}>Làm mới</Button>
        </div>

        {error !== undefined && !data && <Alert className="mt-4">{errorMessage(error)}</Alert>}
        {!data && error === undefined && <PageSpinner />}
        {data && data.items.length === 0 && <EmptyState icon="👥" title="Không có khách hàng phù hợp" />}
        {data && data.items.length > 0 && (
          <div className={`mt-4 overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[820px] text-left text-sm">
              <caption className="sr-only">Danh sách khách hàng</caption>
              <thead className="bg-neutral-50 text-xs text-neutral-600">
                <tr>
                  {["Khách hàng", "Email", "Số điện thoại", "Đơn hàng", "Chi tiêu", "Trạng thái", "Ngày đăng ký", "Thao tác"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-3 font-semibold">
                      <Link href={`/admin/customers/${c.id}`} className="hover:text-brand hover:underline">{c.fullName}</Link>
                      {c.role === "admin" && <span className="ml-2 rounded-full bg-brand-tint px-2 py-0.5 text-[11px] text-brand">Admin</span>}
                    </td>
                    <td className="px-3 py-3">{c.email}</td>
                    <td className="px-3 py-3">{c.phone ?? "—"}</td>
                    <td className="px-3 py-3">{c.orderCount}</td>
                    <td className="px-3 py-3">{formatVND(c.totalSpent)}</td>
                    <td className="px-3 py-3"><ActiveBadge active={c.active} /></td>
                    <td className="px-3 py-3">{formatDate(c.createdAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <Link href={`/admin/customers/${c.id}`} className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100">Xem đơn</Link>
                        <CustomerStatusButton
                          customer={c}
                          onChanged={(u) => setData({ ...data, items: data.items.map((x) => (x.id === u.id ? { ...x, ...u } : x)) })}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-600">
            <span>Tổng cộng <strong>{data.total}</strong> khách hàng</span>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </div>
        )}
      </div>
    </div>
  );
}

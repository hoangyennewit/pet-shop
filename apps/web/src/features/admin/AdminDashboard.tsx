"use client";

import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@pet-shop/shared";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PageSpinner } from "@/components/ui/Spinner";
import { adminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";

const COLORS: Record<OrderStatus, string> = {
  pending: "#f59e0b",
  confirmed: "#0ea5e9",
  processing: "#3b82f6",
  shipping: "#ff6f0a",
  delivered: "#10b981",
  cancelled: "#9ca3af",
  refunded: "#8b5cf6",
};

export function AdminDashboard() {
  const { data, error, reload, silentReload } = useAsync((signal) => adminApi.stats({ signal }), "stats");
  usePolling(silentReload, 30_000, true);

  if (error !== undefined && !data) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(error)}</Alert>
        <Button onClick={reload}>Thử lại</Button>
      </div>
    );
  }
  if (!data) return <PageSpinner />;

  const total = ORDER_STATUSES.reduce((s, k) => s + (data.byStatus[k] ?? 0), 0);
  let acc = 0;
  const stops = ORDER_STATUSES.map((k) => {
    const from = total ? (acc / total) * 100 : 0;
    acc += data.byStatus[k] ?? 0;
    return `${COLORS[k]} ${from}% ${total ? (acc / total) * 100 : 0}%`;
  }).join(", ");

  const cards = [
    { label: "Tổng đơn hàng", value: data.orders.toLocaleString("vi-VN"), icon: "🛒", href: "/admin/orders" },
    { label: "Doanh thu", value: formatVND(data.revenue), icon: "💰", href: "/admin/orders" },
    { label: "Khách hàng", value: data.customers.toLocaleString("vi-VN"), icon: "👥", href: "/admin/customers" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Tổng quan</h1>
        <p className="text-sm text-neutral-500">Thống kê hoạt động cửa hàng</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5 hover:border-brand">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-tint text-2xl" aria-hidden="true">{c.icon}</span>
            <span>
              <span className="block text-sm text-neutral-500">{c.label}</span>
              <span className="block text-2xl font-bold">{c.value}</span>
            </span>
          </Link>
        ))}
      </div>
      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="font-bold">Đơn hàng theo trạng thái</h2>
        <div className="mt-5 flex flex-wrap items-center gap-8">
          <div
            role="img"
            aria-label={`Biểu đồ ${total} đơn hàng theo trạng thái`}
            className="relative size-48 rounded-full"
            style={{ background: total ? `conic-gradient(${stops})` : "#e5e7eb" }}
          >
            <div className="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-white">
              <span className="text-2xl font-bold">{total.toLocaleString("vi-VN")}</span>
              <span className="text-xs text-neutral-500">Đơn hàng</span>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {ORDER_STATUSES.map((k) => (
              <li key={k} className="flex items-center gap-3">
                <span className="size-3 rounded-full" style={{ background: COLORS[k] }} aria-hidden="true" />
                <span className="w-28">{ORDER_STATUS_LABEL[k]}</span>
                <span className="font-semibold">{data.byStatus[k] ?? 0}</span>
                <span className="text-neutral-400">{total ? (((data.byStatus[k] ?? 0) / total) * 100).toFixed(1) : "0.0"}%</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

"use client";

import { ProductImage } from "@/components/ui/ProductImage";
import { CARRIER_LABEL, nextStatuses, type LocationInput, type OrderDto, type OrderStatus } from "@pet-shop/shared";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageSpinner } from "@/components/ui/Spinner";
import { PAYMENT_LABEL } from "@/features/order/components/OrderDetail";
import { TrackingPanel } from "@/features/order/components/TrackingPanel";
import { TrackingTimeline } from "@/features/order/components/TrackingTimeline";
import { StatusBadge } from "@/features/order/status";
import { adminApi, orderDeskApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";
import { LocationForm } from "./LocationForm";

const PAYMENT_STATUS_LABEL: Record<OrderDto["paymentStatus"], string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  refund_pending: "Cần hoàn tiền",
  refunded: "Đã hoàn tiền",
};

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  processing: "Xác nhận đơn",
  shipping: "Bắt đầu giao hàng",
  delivered: "Xác nhận đã giao",
  cancelled: "Từ chối / Hủy đơn",
};

export function AdminOrderDetail({ id, onChanged, scope = "admin" }: { id: string; onChanged: () => void; scope?: "admin" | "staff" }) {
  const desk = orderDeskApi(scope);
  const { data: order, error, setData, silentReload } = useAsync((signal) => desk.order(id, { signal }), id);
  usePolling(silentReload, 15_000, order?.status === "shipping");
  const [target, setTarget] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (error !== undefined && !order) return <Alert>{errorMessage(error)}</Alert>;
  if (!order) return <PageSpinner />;

  const apply = (o: OrderDto) => {
    setData(o);
    onChanged();
  };

  async function run(fn: () => Promise<OrderDto>) {
    setBusy(true);
    setActionError(null);
    try {
      apply(await fn());
      setTarget(null);
      setNote("");
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (status: OrderStatus, location?: LocationInput, n?: string) =>
    run(() => desk.updateStatus(id, { status, note: n || undefined, location }));

  const next = nextStatuses(order.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Chi tiết đơn hàng {order.code}</h2>
        <StatusBadge status={order.status} pill />
      </div>
      <p className="-mt-3 text-xs text-neutral-500">Đặt lúc {formatDateTime(order.createdAt)} · {PAYMENT_LABEL[order.paymentMethod]} · {PAYMENT_STATUS_LABEL[order.paymentStatus]}</p>
      {actionError && !target && <Alert>{actionError}</Alert>}

      <div className="grid gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="font-bold">{order.customer?.fullName ?? order.recipient.name}</p>
          <p className="text-neutral-600">📞 {order.recipient.phone}</p>
          {order.customer && <p className="text-neutral-600">✉️ {order.customer.email}</p>}
        </div>
        <div>
          <p className="font-bold">Địa chỉ giao hàng</p>
          <p className="text-neutral-600">{order.recipient.name}</p>
          <p className="text-neutral-600">{order.recipient.address}</p>
          <p className="text-xs text-neutral-500">{CARRIER_LABEL[order.carrier]}</p>
          {order.note && <p className="mt-1 text-xs text-neutral-500">Ghi chú: {order.note}</p>}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-neutral-50 text-xs text-neutral-600">
            <tr>
              <th scope="col" className="px-3 py-2">Sản phẩm</th>
              <th scope="col" className="px-3 py-2 text-center">SL</th>
              <th scope="col" className="px-3 py-2 text-right">Đơn giá</th>
              <th scope="col" className="px-3 py-2 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {order.items.map((i) => (
              <tr key={i.id}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2">
                    <ProductImage src={i.image ?? undefined} emoji={i.emoji} alt="" className="size-9 shrink-0 rounded-md [&_span]:text-base" />
                    <span>{i.productName} <span className="text-xs text-neutral-500">({i.variantLabel})</span></span>
                  </span>
                </td>
                <td className="px-3 py-2 text-center">{i.quantity}</td>
                <td className="px-3 py-2 text-right">{formatVND(i.unitPrice)}</td>
                <td className="px-3 py-2 text-right">{formatVND(i.unitPrice * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="space-y-1 border-t px-3 py-3 text-sm">
          <div className="flex justify-between"><dt>Tạm tính</dt><dd>{formatVND(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Phí giao hàng</dt><dd>{formatVND(order.shippingFee)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between"><dt>Giảm giá ({order.voucherCode})</dt><dd>−{formatVND(order.discount)}</dd></div>
          )}
          <div className="flex justify-between text-base font-bold"><dt>Tổng tiền</dt><dd className="text-brand">{formatVND(order.total)}</dd></div>
        </dl>
      </div>

      {scope === "admin" && (order.paymentStatus === "refund_pending" || (order.status === "delivered" && order.paymentStatus === "paid")) && (
        <div className="flex justify-end">
          <Button variant="outline" loading={busy} onClick={() => run(() => adminApi.markRefunded(id))}>Xác nhận đã hoàn tiền</Button>
        </div>
      )}

      {next.length > 0 && (
        <div className="flex flex-wrap justify-end gap-3">
          {next.map((s) => (
            <Button
              key={s}
              variant={s === "cancelled" ? "danger" : "primary"}
              onClick={() => {
                setActionError(null);
                setTarget(s);
              }}
            >
              {ACTION_LABEL[s]}
            </Button>
          ))}
        </div>
      )}

      {order.status !== "pending" && order.status !== "cancelled" && (order.courier || order.destination) && (
        <section className="space-y-3">
          <h3 className="font-bold">Bản đồ theo dõi</h3>
          <TrackingPanel order={order} />
        </section>
      )}

      {order.status === "shipping" && (
        <section className="rounded-xl border border-brand-tint bg-brand-cream/60 p-4">
          <h3 className="mb-3 font-bold">Cập nhật vị trí đơn hàng</h3>
          <LocationForm
            key={order.events.length}
            withNote
            submitLabel="Cập nhật vị trí"
            busy={busy}
            error={actionError}
            onSubmit={(location, n) => run(() => desk.updateLocation(id, { location, note: n }))}
          />
        </section>
      )}

      <section>
        <h3 className="mb-3 font-bold">Lịch sử đơn hàng</h3>
        <TrackingTimeline order={order} />
      </section>

      {target === "shipping" && (
        <Modal title="Bắt đầu giao hàng" onClose={() => setTarget(null)} size="lg">
          <p className="mb-3 text-sm text-neutral-600">Nhập vị trí hiện tại của đơn (kho/bưu cục) để khách theo dõi trên bản đồ.</p>
          <LocationForm withNote submitLabel="Bắt đầu giao" busy={busy} error={actionError} onCancel={() => setTarget(null)} onSubmit={(loc, n) => changeStatus("shipping", loc, n)} />
        </Modal>
      )}
      {target && target !== "shipping" && (
        <Modal title={`${ACTION_LABEL[target]}?`} onClose={() => setTarget(null)}>
          <p className="text-sm text-neutral-600">
            Đơn {order.code} sẽ chuyển sang trạng thái “{target === "cancelled" ? "Đã hủy" : target === "processing" ? "Đang xử lý" : "Đã giao"}” và khách hàng sẽ nhận được thông báo.
            {target === "cancelled" && " Tồn kho sẽ được hoàn lại."}
          </p>
          <div className="mt-3">
            <Input label="Ghi chú cho khách (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          </div>
          {actionError && <Alert className="mt-3">{actionError}</Alert>}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTarget(null)}>Đóng</Button>
            <Button variant={target === "cancelled" ? "danger" : "primary"} loading={busy} onClick={() => changeStatus(target, undefined, note.trim())}>
              Xác nhận
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

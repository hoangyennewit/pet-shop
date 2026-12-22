"use client";

import { customerCanCancel, PAYMENT_METHODS } from "@pet-shop/shared";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ProductImage } from "@/components/ui/ProductImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { orderApi, paymentApi } from "@/lib/api/endpoints";
import { isApiError, errorMessage } from "@/lib/errors";
import { formatDateTime, formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";
import { StatusBadge } from "../status";
import { TrackingPanel } from "./TrackingPanel";
import { TrackingTimeline } from "./TrackingTimeline";

export const PAYMENT_LABEL: Record<(typeof PAYMENT_METHODS)[number], string> = {
  bank_transfer: "Chuyển khoản",
  cod: "Thanh toán khi nhận hàng",
  zalopay: "ZaloPay",
};

export function OrderDetail({ id }: { id: string }) {
  const { data: order, error, setData, silentReload } = useAsync((signal) => orderApi.get(id, { signal }), id);
  const { data: paymentInfo } = useAsync((signal) => paymentApi.getByOrder(id, { signal }).catch(() => null), `payment-${id}`);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // Đơn đang giao: làm mới vị trí định kỳ. Đơn khác: làm mới thưa hơn để bắt kịp đổi trạng thái.
  const live = order?.status === "shipping";
  usePolling(silentReload, live ? 15_000 : 60_000, !!order && order.status !== "delivered" && order.status !== "cancelled");

  if (error !== undefined && !order) {
    return (
      <div className="space-y-4">
        <Alert>{isApiError(error) && error.status === 404 ? "Không tìm thấy đơn hàng." : errorMessage(error)}</Alert>
        <Link href="/account/orders" className="text-sm font-semibold text-brand hover:underline">← Về danh sách đơn hàng</Link>
      </div>
    );
  }
  if (!order) return <PageSpinner label="Đang tải đơn hàng..." />;

  async function cancel() {
    setBusy(true);
    setActionError(null);
    try {
      setData(await orderApi.cancel(id));
      setConfirming(false);
    } catch (e) {
      setActionError(errorMessage(e));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  async function payWithZaloPay() {
    setPayBusy(true);
    setActionError(null);
    try {
      const res = await paymentApi.createZaloPayPayment(id);
      window.location.assign(res.orderUrl);
    } catch (e) {
      setActionError(errorMessage(e));
      setPayBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/account/orders" className="text-sm text-brand hover:underline">← Đơn hàng của tôi</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">Đơn hàng {order.code}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-sm text-neutral-500">Đặt lúc {formatDateTime(order.createdAt)} · {PAYMENT_LABEL[order.paymentMethod]}</p>
      </div>

      {actionError && <Alert>{actionError}</Alert>}

      {paymentInfo && paymentInfo.method !== "COD" && (
        <section className="space-y-3 rounded-2xl border border-neutral-200 p-5">
          <h2 className="text-lg font-bold">Thanh toán</h2>
          {paymentInfo.status === "PAID" && (
            <p className="text-sm font-semibold text-emerald-700">Đã thanh toán {formatVND(paymentInfo.amount)}.</p>
          )}
          {paymentInfo.status === "PENDING" && order.status === "pending" && paymentInfo.method === "BANK_TRANSFER" && (
            paymentInfo.instruction?.qrUrl ? (
              <div className="flex flex-wrap items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={paymentInfo.instruction.qrUrl} alt="Mã QR chuyển khoản" className="w-48 rounded-lg border" />
                <div className="space-y-1 text-sm">
                  <p>{paymentInfo.instruction.bankId} · {paymentInfo.instruction.accountNo}</p>
                  <p>{paymentInfo.instruction.accountName}</p>
                  <p>Số tiền: <strong>{formatVND(paymentInfo.amount)}</strong></p>
                  <p>Nội dung: <strong>{paymentInfo.instruction.transferContent}</strong></p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-neutral-600">Cửa hàng sẽ liên hệ gửi thông tin chuyển khoản.</p>
            )
          )}
          {paymentInfo.status === "PENDING" && order.status === "pending" && paymentInfo.method === "ZALOPAY" && (
            <Button type="button" loading={payBusy} onClick={payWithZaloPay}>
              Thanh toán {formatVND(paymentInfo.amount)} qua ZaloPay
            </Button>
          )}
        </section>
      )}

      <section id="theo-doi" className="scroll-mt-24 space-y-5 rounded-2xl border border-neutral-200 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Theo dõi đơn hàng</h2>
          {customerCanCancel(order.status) && (
            <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>Hủy đơn</Button>
          )}
        </div>
        <TrackingTimeline order={order} />
        {order.status !== "cancelled" && <TrackingPanel order={order} />}
      </section>

      <section className="rounded-2xl border border-neutral-200 p-5">
        <h2 className="mb-3 text-lg font-bold">Thông tin giao hàng</h2>
        <p className="font-semibold">{order.recipient.name} · {order.recipient.phone}</p>
        <p className="text-sm text-neutral-600">{order.recipient.address}</p>
        {order.note && <p className="mt-2 text-sm text-neutral-500">Ghi chú: {order.note}</p>}
      </section>

      <section className="rounded-2xl border border-neutral-200 p-5">
        <h2 className="mb-3 text-lg font-bold">Sản phẩm</h2>
        <ul className="divide-y">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-3">
              <ProductImage emoji={i.emoji} alt={i.productName} className="size-14 rounded-md [&_span]:text-2xl" />
              <div className="flex-1">
                <Link href={`/products/${i.productSlug}`} className="text-sm font-semibold hover:text-brand">{i.productName}</Link>
                <p className="text-xs text-neutral-500">{i.variantLabel} · x{i.quantity}</p>
              </div>
              <p className="text-sm font-bold">{formatVND(i.unitPrice * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
          <div className="flex justify-between"><dt>Tạm tính</dt><dd>{formatVND(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Phí giao hàng</dt><dd>{order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)}</dd></div>
          {"discountAmount" in order && Number(order.discountAmount) > 0 && (
            <div className="flex justify-between text-emerald-700"><dt>Giảm giá</dt><dd>-{formatVND(Number(order.discountAmount))}</dd></div>
          )}
          <div className="flex justify-between text-base font-bold"><dt>Tổng cộng</dt><dd className="text-brand">{formatVND(order.total)}</dd></div>
        </dl>
      </section>

      {confirming && (
        <Modal title="Hủy đơn hàng?" onClose={() => setConfirming(false)}>
          <p className="text-sm text-neutral-600">Đơn {order.code} sẽ bị hủy và không thể khôi phục.</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirming(false)}>Giữ đơn</Button>
            <Button variant="danger" loading={busy} onClick={cancel}>Xác nhận hủy</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

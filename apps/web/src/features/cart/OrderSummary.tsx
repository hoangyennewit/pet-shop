import { formatVND } from "@/lib/format";

export function OrderSummary({ subtotal, shippingFee, discount = 0, total }: { subtotal: number; shippingFee: number; discount?: number; total: number }) {
  return (
    <div className="rounded-2xl border border-neutral-300 p-5">
      <h2 className="font-bold">Tổng đơn hàng</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-neutral-600">Tạm tính</dt><dd>{formatVND(subtotal)}</dd></div>
        <div className="flex justify-between">
          <dt className="text-neutral-600">Phí vận chuyển</dt>
          <dd>{shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-700"><dt>Giảm giá</dt><dd>−{formatVND(discount)}</dd></div>
        )}
        <div className="flex justify-between border-t pt-3 text-base font-bold"><dt>Tổng cộng</dt><dd className="text-brand">{formatVND(total)}</dd></div>
      </dl>
    </div>
  );
}

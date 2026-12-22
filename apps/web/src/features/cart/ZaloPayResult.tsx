"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { paymentApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

/** Trang ZaloPay trả khách về: hỏi trạng thái thật của giao dịch, không tin tham số trên URL. */
export function ZaloPayResult({ orderId }: { orderId: string }) {
  const { data, error, loading, reload } = useAsync(
    (signal) => paymentApi.zalopaySync(orderId).catch(() => paymentApi.info(orderId, { signal })),
    `zalopay-${orderId}`,
  );
  const [busy, setBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const payable = data?.status === "unpaid" && data.zalopayEnabled;

  async function payAgain() {
    setBusy(true);
    setPayError(null);
    try {
      window.location.assign((await paymentApi.zalopay(orderId)).payUrl);
    } catch (e) {
      setPayError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto my-10 max-w-xl rounded-2xl border border-neutral-200 bg-white p-6 text-center">
      <h1 className="text-xl font-bold">Kết quả thanh toán ZaloPay</h1>
      <p className="mt-3 text-sm text-neutral-600" aria-live="polite">
        {loading
          ? "Đang kiểm tra giao dịch..."
          : data?.status === "paid"
            ? `Đã thanh toán ${formatVND(data.amount)}.`
            : "Chưa nhận được xác nhận thanh toán. Nếu bạn vừa thanh toán, hãy kiểm tra lại sau ít phút."}
      </p>
      {(payError || error !== undefined) && <Alert className="mt-4">{payError ?? errorMessage(error)}</Alert>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={`/account/orders/${orderId}`} className="inline-flex h-10 items-center rounded-full border border-neutral-300 px-4 text-sm font-semibold hover:bg-neutral-50">
          Xem đơn hàng
        </Link>
        {data?.status !== "paid" && (
          <Button type="button" variant="outline" onClick={reload} loading={loading}>
            Kiểm tra lại
          </Button>
        )}
        {payable && (
          <Button type="button" onClick={payAgain} loading={busy}>
            Thanh toán lại
          </Button>
        )}
      </div>
    </section>
  );
}

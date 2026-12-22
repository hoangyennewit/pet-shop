"use client";

/* eslint-disable @next/next/no-img-element -- ảnh QR do VietQR tạo */
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { paymentApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { useAsync, usePolling } from "@/lib/use-async";

export function PaymentPanel({ orderId, onPaid }: { orderId: string; onPaid: () => void }) {
  const { data: info, setData, silentReload } = useAsync((signal) => paymentApi.info(orderId, { signal }), `pay-${orderId}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  usePolling(silentReload, 10_000, info?.status === "unpaid" && !!info.qr);

  const paid = info?.status === "paid";
  useEffect(() => {
    if (paid) onPaid();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ báo một lần khi chuyển sang đã trả
  }, [paid]);

  // Quay về từ ZaloPay: hỏi lại trạng thái thật một lần.
  const zalopayPending = info?.method === "zalopay" && info.status === "unpaid" && info.zalopayEnabled;
  useEffect(() => {
    if (zalopayPending) paymentApi.zalopaySync(orderId).then(setData, () => {});
  }, [zalopayPending, orderId, setData]);

  if (!info || info.method === "cod") return null;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-neutral-200 p-5">
      <h2 className="text-lg font-bold">Thanh toán</h2>
      {error && <Alert>{error}</Alert>}
      {info.status === "paid" && <p className="font-semibold text-emerald-700">Đã thanh toán {formatVND(info.amount)}.</p>}
      {info.status === "refund_pending" && <p className="text-sm">Đơn đã hủy, cửa hàng sẽ hoàn lại {formatVND(info.amount)}.</p>}
      {info.status === "refunded" && <p className="text-sm">Cửa hàng đã hoàn lại {formatVND(info.amount)}.</p>}
      {info.status === "unpaid" && info.method === "bank_transfer" &&
        (info.qr ? (
          <div className="flex flex-wrap items-center gap-4">
            <img src={info.qr.url} alt="Mã QR chuyển khoản" className="w-48" />
            <p className="text-sm">
              {info.qr.bankId} · {info.qr.accountNo}
              <br />
              {info.qr.accountName}
              <br />
              Số tiền: <strong>{formatVND(info.amount)}</strong>
              <br />
              Nội dung: <strong>{info.qr.content}</strong>
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">Cửa hàng sẽ liên hệ gửi thông tin chuyển khoản.</p>
        ))}
      {info.status === "unpaid" && info.method === "zalopay" &&
        (info.zalopayEnabled ? (
          <div className="flex flex-wrap gap-2">
            <Button loading={busy} onClick={() => run(async () => { window.location.href = (await paymentApi.zalopay(orderId)).payUrl; })}>
              Thanh toán {formatVND(info.amount)} qua ZaloPay
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => run(async () => setData(await paymentApi.zalopaySync(orderId)))}>
              Kiểm tra trạng thái
            </Button>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">Cửa hàng chưa bật thanh toán ZaloPay.</p>
        ))}
    </section>
  );
}

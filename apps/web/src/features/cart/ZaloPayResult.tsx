"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { paymentApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";

type ZaloPayStatus = "PAID" | "PENDING" | "FAILED";

export function ZaloPayResult({ orderId }: { orderId: string }) {
  const [status, setStatus] = useState<ZaloPayStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const result = await paymentApi.syncZaloPayPayment(orderId);
      setStatus(result.status);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  }, [orderId]);

  useEffect(() => {
    let active = true;
    paymentApi.syncZaloPayPayment(orderId)
      .then((result) => {
        if (active) setStatus(result.status);
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  async function retryPayment() {
    setRedirecting(true);
    setError(null);
    try {
      const payment = await paymentApi.createZaloPayPayment(orderId);
      window.location.assign(payment.orderUrl);
    } catch (err) {
      setError(errorMessage(err));
      setRedirecting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
      <h1 className="text-xl font-bold">Kết quả thanh toán ZaloPay</h1>
      <p className="mt-3 text-sm text-neutral-600" aria-live="polite">
        {checking
          ? "Đang kiểm tra giao dịch..."
          : status === "PAID"
            ? "Thanh toán thành công."
            : status === "FAILED"
              ? "Giao dịch chưa hoàn tất. Bạn có thể thử thanh toán lại."
              : "Chưa nhận được xác nhận thanh toán. Nếu bạn vừa thanh toán, hãy kiểm tra lại sau ít phút."}
      </p>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={`/account/orders/${orderId}`}
          className="inline-flex h-10 items-center rounded-lg border border-neutral-300 px-4 text-sm font-semibold hover:bg-neutral-50"
        >
          Xem đơn hàng
        </Link>
        {status !== "PAID" && (
          <Button type="button" variant="outline" onClick={checkStatus} loading={checking}>
            Kiểm tra lại
          </Button>
        )}
        {status === "FAILED" && (
          <Button type="button" onClick={retryPayment} loading={redirecting}>
            Thử thanh toán lại
          </Button>
        )}
      </div>
    </section>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import type { QrInfo } from '../types';
import { formatPrice } from '../utils/format-price';

interface Props {
  qr: QrInfo | null;
  onClose: () => void;
  onDone: () => void;
}

export function QrPaymentDialog({ qr, onClose, onDone }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (qr && !d.open) d.showModal();
    if (!qr && d.open) d.close();
  }, [qr]);

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(92vw,380px)] rounded-2xl p-6 backdrop:bg-black/50">
      {qr && (
        <div className="text-center">
          <h2 className="text-lg font-bold text-[#12224b]">Quét mã để thanh toán</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.imageUrl} alt="Mã QR chuyển khoản" className="mx-auto my-4 size-56" />
          <p className="text-sm text-slate-600">Số tiền</p>
          <p className="text-xl font-bold text-[#12224b]">{formatPrice(qr.amount)}</p>
          <p className="mt-2 text-sm text-slate-600">
            Nội dung chuyển khoản: <strong className="text-[#12224b]">{qr.transferNote}</strong>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Trạng thái đơn sẽ cập nhật sau khi cửa hàng nhận được xác nhận thanh toán.
          </p>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-slate-300 text-sm font-semibold text-[#12224b]"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={onDone}
              className="h-11 flex-1 rounded-xl bg-[#e8260a] text-sm font-bold text-white"
            >
              Xem đơn hàng
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
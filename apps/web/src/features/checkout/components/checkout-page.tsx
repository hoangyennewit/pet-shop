'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useCheckout } from '../hooks/use-checkout';
import { useCheckoutData } from '../hooks/use-checkout-data';
import type { CheckoutData } from '../types';
import { syncCart } from '@/features/cart/api';
import { useCart } from '@/features/cart/CartProvider';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { OrderSummary } from './order-summary';
import { PaymentMethods } from './payment-methods';
import { QrPaymentDialog } from './qr-payment-dialog';
import { ShippingForm } from './shipping-form';

export function CheckoutPage() {
  const { items: cartItems, hydrated } = useCart();
  const syncLocalCart = useCallback(
    () =>
      syncCart(
        cartItems.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
          selected: true,
        })),
      ).then((result) => result.itemCount),
    [cartItems],
  );
  const { data, error } = useCheckoutData(syncLocalCart, hydrated);

  if (error) return <Alert className="m-8">{error}</Alert>;
  if (!data) return <p className="p-8 text-center text-slate-500">Đang tải thông tin thanh toán...</p>;
  if (data.items.length === 0) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <EmptyState
          icon="🛒"
          title="Giỏ hàng của bạn đang trống"
          action={<ButtonLink href="/shop">Tiếp tục mua sắm</ButtonLink>}
        />
      </div>
    );
  }

  return <CheckoutView data={data} />;
}

// Tách riêng để state khởi tạo từ dữ liệu đã tải xong
function CheckoutView({ data }: { data: CheckoutData }) {
  const { clear } = useCart();
  const c = useCheckout(data, clear);

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_420px]">
      <ShippingForm
        value={c.form}
        errors={c.errors}
        onChange={c.updateAddress}
        hasSavedAddress={c.hasSavedAddress}
        isDefault={c.isDefaultAddress}
        saving={c.savingDefault}
        onSetDefault={c.setDefaultAddress}
      />

      <aside className="h-fit space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-6">
        <OrderSummary
          items={data.items}
          vouchers={data.vouchers}
          selected={c.vouchers}
          onVoucherChange={c.setVouchers}
          totals={c.totals}
        />
        <PaymentMethods value={c.payment} onChange={c.setPayment} />

        {c.unavailableItems.length > 0 && (
          <Alert tone="info">
            Có sản phẩm đã hết hàng hoặc số lượng vượt tồn kho.{" "}
            <Link href="/cart" className="font-semibold underline">
              Quay lại giỏ hàng để điều chỉnh
            </Link>
          </Alert>
        )}
        {c.message && <p role="status" className="text-sm text-[#12224b]">{c.message}</p>}

        <button
          type="button"
          onClick={c.placeOrder}
          disabled={c.submitting || !!c.orderId || c.unavailableItems.length > 0}
          className="h-14 w-full rounded-full bg-[#e8260a] font-bold text-white disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e8260a] outline-none"
        >
          {c.submitting ? 'Đang đặt hàng...' : c.orderId ? 'Đã đặt hàng' : 'Đặt hàng'}
        </button>
        {c.orderId && (
          <Link
            href={`/account/orders/${c.orderId}`}
            className="block text-center text-sm font-semibold text-[#12224b] underline"
          >
            Xem chi tiết đơn hàng
          </Link>
        )}
      </aside>

      <QrPaymentDialog qr={c.qr} onClose={c.closeQr} onDone={c.goToOrder} />
    </main>
  );
}
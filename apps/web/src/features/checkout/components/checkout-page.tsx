'use client';

import { useCheckout } from '../hooks/use-checkout';
import { useCheckoutData } from '../hooks/use-checkout-data';
import type { CheckoutData } from '../types';
import { useCart } from '@/context/CartContext';
import { OrderSummary } from './order-summary';
import { PaymentMethods } from './payment-methods';
import { QrPaymentDialog } from './qr-payment-dialog';
import { ShippingForm } from './shipping-form';

export function CheckoutPage() {
  const { items: cartItems, syncCartToBackend } = useCart();
  const syncLocalCart = cartItems.length > 0 ? syncCartToBackend : undefined;
  const { data, error } = useCheckoutData(syncLocalCart);

  if (error) return <p role="alert" className="p-8 text-center text-red-600">{error}</p>;
  if (!data) return <p className="p-8 text-center text-slate-500">Đang tải thông tin thanh toán...</p>;
  if (data.items.length === 0) return <p className="p-8 text-center text-slate-500">Giỏ hàng của bạn đang trống.</p>;

  return <CheckoutView data={data} />;
}

// Tách riêng để state khởi tạo từ dữ liệu đã tải xong
function CheckoutView({ data }: { data: CheckoutData }) {
  const { clearSelectedItems } = useCart();
  const c = useCheckout(data, clearSelectedItems);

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

        {c.message && <p role="status" className="text-sm text-[#12224b]">{c.message}</p>}

        <button
          type="button"
          onClick={c.placeOrder}
          disabled={c.submitting || !!c.orderId}
          className="h-14 w-full rounded-full bg-[#e8260a] font-bold text-white disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e8260a] outline-none"
        >
          {c.submitting ? 'Đang đặt hàng...' : c.orderId ? 'Đã đặt hàng' : 'Đặt hàng'}
        </button>
      </aside>

      <QrPaymentDialog qr={c.qr} onClose={c.closeQr} onDone={c.goToOrder} />
    </main>
  );
}
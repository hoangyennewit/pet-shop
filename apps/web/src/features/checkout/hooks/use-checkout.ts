'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { createOrder, createZaloPayPayment, saveDefaultAddress } from '../api';
import type {
  AddressForm,
  CheckoutData,
  PaymentMethod,
  QrInfo,
  SelectedVouchers,
} from '../types';
import { calcTotals } from '../utils/calc-totals';
import { validateAddress, type AddressErrors } from '../utils/validate-address';

const EMPTY: AddressForm = { fullName: '', address: '', phone: '', email: '' };

const sameAddress = (a: AddressForm, b: AddressForm | null) =>
  !!b && a.fullName === b.fullName && a.address === b.address && a.phone === b.phone && a.email === b.email;

export function useCheckout(data: CheckoutData, onOrderCreated: () => void) {
  const router = useRouter();
  const [form, setForm] = useState<AddressForm>(data.address ?? EMPTY);
  const [savedAddress, setSavedAddress] = useState(data.address);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [vouchers, setVouchers] = useState<SelectedVouchers>({ shop: null, system: null, shipping: null });
  const [payment, setPayment] = useState<PaymentMethod>('COD');
  const [submitting, setSubmitting] = useState(false);
  const [savingDefault, setSavingDefault] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [qr, setQr] = useState<QrInfo | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const totals = useMemo(
    () => calcTotals(data.items, data.shippingFee, vouchers),
    [data.items, data.shippingFee, vouchers],
  );

  const updateAddress = (patch: Partial<AddressForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(patch).map((k) => [k, undefined])) }));
  };

  const setDefaultAddress = async () => {
    const e = validateAddress(form);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSavingDefault(true);
    setMessage(null);
    try {
      await saveDefaultAddress(form);
      setSavedAddress(form);
      setMessage('Đã đặt làm địa chỉ mặc định');
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSavingDefault(false);
    }
  };

  const placeOrder = async () => {
    const e = validateAddress(form);
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    setMessage(null);
    try {
      const promotion = vouchers.shop ?? vouchers.system ?? vouchers.shipping;
      const result = await createOrder({
        shippingAddress: {
          recipientName: form.fullName,
          phone: form.phone,
          address: form.address,
        },
        paymentMethod: payment,
        ...(promotion ? { promotionCode: promotion.code } : {}),
      });
      setOrderId(result.orderId);
      onOrderCreated();

      if (payment === 'ZALOPAY') {
        const paymentLink = await createZaloPayPayment(result.orderId);
        window.location.assign(paymentLink.orderUrl);
        return;
      }

      if (result.paymentUrl) window.location.assign(result.paymentUrl);
      else if (result.qr) {
        setQr(result.qr);
      } else {
        setMessage('Đặt hàng thành công! Đang chuyển về trang chủ...');
        window.setTimeout(() => router.replace('/'), 2000);
      }
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    form, errors, updateAddress,
    hasSavedAddress: !!savedAddress,
    isDefaultAddress: sameAddress(form, savedAddress),
    setDefaultAddress, savingDefault,
    vouchers, setVouchers,
    payment, setPayment,
    totals, placeOrder, submitting, message, orderId,
    qr, closeQr: () => setQr(null),
    goToOrder: () => orderId && router.push(`/orders/${orderId}`),
  };
}
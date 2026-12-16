'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { createOrder, saveDefaultAddress } from '../api';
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

export function useCheckout(data: CheckoutData) {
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
      const result = await createOrder({
        items: data.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shipping: form,
        voucherCodes: Object.values(vouchers).flatMap((v) => (v ? [v.code] : [])),
        paymentMethod: payment,
      });

      if (result.paymentUrl) window.location.assign(result.paymentUrl);
      else if (result.qr) {
        setOrderId(result.orderId);
        setQr(result.qr);
      } else router.push(`/orders/${result.orderId}`);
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
    totals, placeOrder, submitting, message,
    qr, closeQr: () => setQr(null),
    goToOrder: () => orderId && router.push(`/orders/${orderId}`),
  };
}
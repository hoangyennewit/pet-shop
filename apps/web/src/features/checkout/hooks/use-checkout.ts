'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  createOrder,
  createZaloPayPayment,
  getBankTransferQr,
  saveDefaultAddress,
} from '../api';
import type {
  AddressForm,
  CheckoutData,
  PaymentMethod,
  QrInfo,
  SelectedVouchers,
} from '../types';
import { calcTotals } from '../utils/calc-totals';
import { validateAddress, type AddressErrors } from '../utils/validate-address';

const EMPTY: AddressForm = { fullName: '', address: '', phone: '' };

const sameAddress = (a: AddressForm, b: AddressForm | null) =>
  !!b && a.fullName === b.fullName && a.address === b.address && a.phone === b.phone;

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
  const unavailableItems = data.items.filter(
    (item) =>
      !item.purchasable ||
      (item.available !== null && item.quantity > item.available),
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
    if (unavailableItems.length > 0) {
      setMessage('Có sản phẩm đã hết hàng hoặc không đủ số lượng. Vui lòng kiểm tra lại giỏ hàng.');
      return;
    }
    const e = validateAddress(form);
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    setMessage(null);
    let createdOrderId: string | null = null;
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
      createdOrderId = result.orderId;
      setOrderId(result.orderId);
      onOrderCreated();

      if (payment === 'ZALOPAY') {
        const paymentLink = await createZaloPayPayment(result.orderId);
        window.location.assign(paymentLink.orderUrl);
        return;
      }

      if (payment === 'BANK_TRANSFER') {
        setQr(await getBankTransferQr(result.orderId));
        return;
      }

      router.push(`/account/orders/${result.orderId}`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Vui lòng thử lại.';
      setMessage(
        createdOrderId
          ? `Đơn hàng đã được tạo nhưng chưa hoàn tất thao tác thanh toán. ${detail} Vui lòng mở chi tiết đơn hàng để tiếp tục.`
          : detail,
      );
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
    unavailableItems,
    qr, closeQr: () => setQr(null),
    goToOrder: () => orderId && router.push(`/account/orders/${orderId}`),
  };
}
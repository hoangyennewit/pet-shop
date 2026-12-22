"use client";

import {
  calcOrderTotals,
  CARRIER_LABEL,
  CARRIERS,
  createOrderSchema,
  SHIPPING_ZONES,
  type Carrier,
  type PaymentMethod,
  type ShippingZoneId,
} from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/features/auth/AuthProvider";
import { variantAvailable } from "@/features/catalog/lib";
import { addressApi, orderApi, promotionApi, paymentApi } from "@/lib/api/endpoints";
import { useAsync } from "@/lib/use-async";
import { errorMessage, fieldErrorsFromApi, isApiError, type FieldErrors } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { isSelected } from "@/lib/cart";
import { PLACES } from "@/lib/places";
import { useCart } from "./CartProvider";
import { OrderSummary } from "./OrderSummary";
import { useCartLines } from "./useCartLines";

const PAYMENTS: { value: PaymentMethod; label: string; icon: string; hint: string }[] = [
  { value: "bank_transfer", label: "Chuyển khoản trước", icon: "💳", hint: "Quét mã QR ở trang đơn hàng sau khi đặt." },
  { value: "zalopay", label: "Ví ZaloPay", icon: "📱", hint: "Đặt hàng xong sẽ chuyển sang ZaloPay để thanh toán." },
  { value: "cod", label: "Nhận hàng thanh toán", icon: "📦", hint: "Thanh toán tiền mặt cho nhân viên giao hàng." },
];

export function CheckoutView() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, removeMany, flush } = useCart();
  const { lines, loading, error: loadError, reload } = useCartLines();
  const [payment, setPayment] = useState<PaymentMethod>("bank_transfer");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const saved = useAsync((signal) => addressApi.list({ signal }).catch(() => []), "checkout-addresses").data ?? [];
  const vouchers = useAsync((signal) => promotionApi.active({ signal }).catch(() => []), "checkout-vouchers").data ?? [];
  const [voucherCode, setVoucherCode] = useState("");
  const [zone, setZone] = useState<ShippingZoneId | "">("");
  const [carrier, setCarrier] = useState<Carrier>("standard");
  const delivery = { shippingZone: zone || undefined, carrier };
  const picked = saved.find((a) => a.id === (pickedId ?? saved.find((x) => x.isDefault)?.id));

  if (items.length === 0 && !busy) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <EmptyState icon="🛒" title="Giỏ hàng đang trống" action={<ButtonLink href="/shop">Tiếp tục mua sắm</ButtonLink>} />
      </div>
    );
  }
  if (loading) return <PageSpinner label="Đang chuẩn bị đơn hàng..." />;
  if (loadError !== undefined) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <Alert>{errorMessage(loadError)}</Alert>
        <Button className="mt-4" onClick={reload}>Thử lại</Button>
      </div>
    );
  }

  const chosen = lines.filter((l) => isSelected(l.item));
  const buyable = chosen.filter((l) => variantAvailable(l.variant) && (l.variant.stock === null || l.item.quantity <= l.variant.stock));
  const skipped = chosen.length - buyable.length;
  const priceLines = buyable.map((l) => ({ unitPrice: l.variant.price, quantity: l.item.quantity }));
  const base = calcOrderTotals(priceLines, undefined, delivery);
  // Giỏ đổi làm đơn không còn đủ điều kiện thì tự bỏ mã.
  const voucher = vouchers.find((v) => v.code === voucherCode && base.subtotal >= v.minOrderValue);
  const totals = calcOrderTotals(priceLines, voucher, delivery);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const place = PLACES.find((p) => p.label === fd.get("area")) ?? (picked?.lat != null && picked.lng != null ? { lat: picked.lat, lng: picked.lng } : undefined);
    const note = String(fd.get("note") ?? "").trim();
    const parsed = createOrderSchema.safeParse({
      items: buyable.map((l) => ({ variantId: l.item.variantId, quantity: l.item.quantity })),
      recipient: { name: fd.get("name"), phone: fd.get("phone"), address: fd.get("address"), lat: place?.lat, lng: place?.lng },
      paymentMethod: payment,
      note: note || undefined,
      voucherCode: voucher?.code,
      ...delivery,
    });
    if (!parsed.success) {
      const fe: FieldErrors = {};
      for (const i of parsed.error.issues) {
        const key = i.path[0] === "recipient" ? String(i.path[1]) : String(i.path[0]);
        if (!fe[key]) fe[key] = i.message;
      }
      setErrors(fe);
      setFormError(fe.items ?? null);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      const order = await orderApi.create(parsed.data);
      removeMany(buyable.map((l) => l.item.variantId));
      if (payment === "zalopay") {
        try {
          const { payUrl } = await paymentApi.zalopay(order.id);
          await flush();
          window.location.assign(payUrl);
          return;
        } catch {
          // Đơn đã tạo: trang đơn hàng cho bấm thanh toán lại.
        }
      }
      router.push(`/account/orders/${order.id}`);
    } catch (err) {
      const fe = fieldErrorsFromApi(err);
      if (Object.keys(fe).length) setErrors(fe);
      setFormError(errorMessage(err));
      if (isApiError(err, "OUT_OF_STOCK")) reload();
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section className="rounded-2xl border border-neutral-300 p-5 sm:p-8">
          <h1 className="text-lg font-bold text-[#0b2a5b]">Thông tin thanh toán</h1>
          <div className="mt-5 space-y-4">
            {formError && <Alert>{formError}</Alert>}
            {saved.length > 0 && (
              <Select label="Địa chỉ đã lưu" className="w-full" value={picked?.id ?? ""} onChange={(e) => setPickedId(e.target.value)}>
                {saved.map((a) => (
                  <option key={a.id} value={a.id}>{a.label} · {a.name} · {a.address}</option>
                ))}
              </Select>
            )}
            <Input key={`n${picked?.id}`} label="Họ tên" name="name" required defaultValue={picked?.name ?? user?.fullName} placeholder="Nhập họ và tên" autoComplete="name" error={errors.name} />
            <Input key={`a${picked?.id}`} label="Địa chỉ giao hàng" name="address" required defaultValue={picked?.address} placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành" autoComplete="street-address" error={errors.address} />
            <Input key={`p${picked?.id}`} label="Số điện thoại" name="phone" type="tel" required defaultValue={picked?.phone ?? user?.phone ?? ""} placeholder="Ví dụ: 0912345678" autoComplete="tel" error={errors.phone} />
            <div>
              <Select label="Khu vực giao (để hiển thị bản đồ theo dõi)" name="area" className="w-full" defaultValue="">
                <option value="">Không chọn</option>
                {PLACES.filter((p) => !p.label.startsWith("Kho")).map((p) => (
                  <option key={p.label} value={p.label}>{p.label.replace("Bưu cục ", "Gần ")}</option>
                ))}
              </Select>
            </div>
            <Input label="Ghi chú (không bắt buộc)" name="note" maxLength={500} placeholder="Ví dụ: giao giờ hành chính" error={errors.note} />
            <p className="text-xs text-neutral-500">Thông báo đơn hàng sẽ được gửi tới {user?.email}.</p>
          </div>
        </section>

        <aside className="space-y-4 self-start">
          <h2 className="text-lg font-bold text-[#0b2a5b]">Đơn hàng của bạn</h2>
          {skipped > 0 && (
            <Alert tone="info">
              {skipped} sản phẩm hết hàng hoặc không đủ số lượng nên không được tính. <Link href="/cart" className="font-semibold underline">Xem giỏ hàng</Link>
            </Alert>
          )}
          <ul className="divide-y rounded-2xl border border-neutral-200 bg-neutral-50 px-4">
            {buyable.map(({ item, product, variant }) => (
              <li key={item.variantId} className="flex justify-between gap-3 py-3 text-sm">
                <span>
                  {product.name} <span className="text-neutral-500">({variant.label})</span> <strong>× {item.quantity}</strong>
                </span>
                <span className="shrink-0 font-semibold">{formatVND(variant.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          {vouchers.length > 0 && (
            <Select label="Mã giảm giá" className="w-full" value={voucher?.code ?? ""} onChange={(e) => setVoucherCode(e.target.value)}>
              <option value="">Không dùng mã</option>
              {vouchers.map((v) => (
                <option key={v.code} value={v.code} disabled={base.subtotal < v.minOrderValue}>
                  {v.code} — {v.name}
                </option>
              ))}
            </Select>
          )}
          <Select label="Vùng tính phí vận chuyển" className="w-full" value={zone} onChange={(e) => setZone(e.target.value as ShippingZoneId | "")}>
            <option value="">Mức phí chung</option>
            {SHIPPING_ZONES.map((z) => (
              <option key={z.id} value={z.id}>{z.label}</option>
            ))}
          </Select>
          <Select label="Hình thức giao" className="w-full" value={carrier} onChange={(e) => setCarrier(e.target.value as Carrier)}>
            {CARRIERS.map((c) => (
              <option key={c} value={c}>{CARRIER_LABEL[c]}</option>
            ))}
          </Select>
          <OrderSummary {...totals} />
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold">Phương thức thanh toán</legend>
            {PAYMENTS.map((p) => (
              <label key={p.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${payment === p.value ? "border-brand bg-brand-cream" : "border-neutral-300"}`}>
                <input type="radio" name="payment" value={p.value} checked={payment === p.value} onChange={() => setPayment(p.value)} className="mt-1 accent-[#ff6f0a]" />
                <span>
                  <span className="font-semibold">{p.icon} {p.label}</span>
                  <span className="block text-xs text-neutral-500">{p.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <Button type="submit" size="lg" loading={busy} disabled={buyable.length === 0} className="w-full">
            Đặt hàng · {formatVND(totals.total)}
          </Button>
        </aside>
      </form>
    </div>
  );
}

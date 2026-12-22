import type { GeoPointDto, OrderDto, OrderSummaryDto } from '@pet-shop/shared';
import type { Order } from '../../database/entities.js';

const point = (lat: number | null, lng: number | null, label: string | null): GeoPointDto | null =>
  lat !== null && lng !== null ? { lat, lng, label: label ?? '' } : null;

/** Ảnh đại diện hiện tại của sản phẩm theo slug. */
export type ProductImages = ReadonlyMap<string, string>;

export function toOrderDto(o: Order, images: ProductImages, withCustomer = false): OrderDto {
  const items = [...o.items].sort((a, b) => a.position - b.position);
  const events = [...o.events].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return {
    id: o.id,
    code: o.code,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    discount: o.discount,
    voucherCode: o.voucherCode,
    shippingZone: o.shippingZone,
    carrier: o.carrier,
    note: o.note,
    items: items.map((i) => ({
      id: i.id,
      productSlug: i.productSlug,
      productName: i.productName,
      emoji: i.emoji,
      image: images.get(i.productSlug) ?? null,
      variantLabel: i.variantLabel,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    })),
    subtotal: o.subtotal,
    shippingFee: o.shippingFee,
    total: o.total,
    recipient: { name: o.recipientName, phone: o.recipientPhone, address: o.recipientAddress },
    destination: point(o.destLat, o.destLng, o.recipientAddress),
    courier: point(o.courierLat, o.courierLng, o.courierLabel),
    events: events.map((e) => ({
      id: e.id,
      status: e.status,
      title: e.title,
      note: e.note,
      location: point(e.lat, e.lng, e.locationLabel),
      createdAt: e.createdAt.toISOString(),
    })),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    ...(withCustomer && o.user
      ? { customer: { id: o.user.id, fullName: o.user.fullName, email: o.user.email, phone: o.user.phone } }
      : {}),
  };
}

export function toOrderSummaryDto(o: Order, images: ProductImages, withCustomer = false): OrderSummaryDto {
  const items = [...o.items].sort((a, b) => a.position - b.position);
  const first = items[0];
  return {
    id: o.id,
    code: o.code,
    status: o.status,
    total: o.total,
    itemCount: items.length,
    firstItem: {
      productName: first?.productName ?? '',
      emoji: first?.emoji ?? '',
      image: images.get(first?.productSlug ?? '') ?? null,
      productSlug: first?.productSlug ?? '',
      quantity: first?.quantity ?? 0,
      unitPrice: first?.unitPrice ?? 0,
    },
    createdAt: o.createdAt.toISOString(),
    ...(withCustomer && o.user ? { customer: { id: o.user.id, fullName: o.user.fullName } } : {}),
  };
}

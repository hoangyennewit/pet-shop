"use client";

import type { OrderDto } from "@pet-shop/shared";
import { useMemo } from "react";
import { TrackingMap } from "./TrackingMap";

/** Bản đồ + thông tin vị trí của một đơn (dùng cho khách và admin). */
export function TrackingPanel({ order }: { order: OrderDto }) {
  const trail = useMemo(() => order.events.filter((e) => e.location).map((e) => e.location!), [order.events]);
  const showMap = order.courier || order.destination;
  const shipping = order.status === "shipping";
  if (!showMap) return null;
  return (
    <div>
      <TrackingMap courier={order.courier} destination={order.destination} trail={trail} className="h-72 sm:h-96" />
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-brand-cream p-3">
          <dt className="text-xs text-neutral-500">Vị trí hiện tại{shipping ? " (tự cập nhật mỗi 15 giây)" : ""}</dt>
          <dd className="font-semibold">{order.courier ? order.courier.label : "Chưa bàn giao cho đơn vị vận chuyển"}</dd>
        </div>
        <div className="rounded-lg bg-brand-cream p-3">
          <dt className="text-xs text-neutral-500">Điểm giao</dt>
          <dd className="font-semibold">{order.destination?.label ?? order.recipient.address}</dd>
        </div>
      </dl>
    </div>
  );
}

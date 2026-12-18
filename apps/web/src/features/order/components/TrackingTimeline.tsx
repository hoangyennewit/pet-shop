import { ORDER_STATUS_LABEL, type OrderDto, type OrderStatus } from "@pet-shop/shared";
import { formatDateTime } from "@/lib/format";

const STEPS: OrderStatus[] = ["pending", "processing", "shipping", "delivered"];
const STEP_LABEL: Record<OrderStatus, string> = { ...ORDER_STATUS_LABEL, pending: "Đã đặt hàng" };

export function TrackingTimeline({ order }: { order: OrderDto }) {
  const reached = order.status === "cancelled" ? -1 : STEPS.indexOf(order.status);
  const events = [...order.events].reverse();

  return (
    <div>
      {order.status !== "cancelled" && (
        <ol className="mb-6 flex items-center" aria-label="Tiến trình đơn hàng">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none" aria-current={i === reached ? "step" : undefined}>
              <div className="flex flex-col items-center gap-1">
                <span className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${i <= reached ? "bg-brand text-white" : "bg-neutral-200 text-neutral-500"}`}>
                  {i < reached || order.status === "delivered" ? "✓" : i + 1}
                </span>
                <span className={`text-center text-xs ${i <= reached ? "font-semibold text-brand" : "text-neutral-500"}`}>{STEP_LABEL[s]}</span>
              </div>
              {i < STEPS.length - 1 && <span className={`mx-2 mb-5 h-0.5 flex-1 ${i < reached ? "bg-brand" : "bg-neutral-200"}`} aria-hidden="true" />}
            </li>
          ))}
        </ol>
      )}

      <ul className="space-y-4 border-l-2 border-brand-tint pl-5">
        {events.map((e, i) => (
          <li key={e.id} className="relative">
            <span aria-hidden="true" className={`absolute top-1 -left-[27px] size-3 rounded-full ${i === 0 ? (e.status === "cancelled" ? "bg-red-500" : "bg-brand") : "bg-neutral-300"}`} />
            <p className={`text-sm ${i === 0 ? "font-semibold" : "text-neutral-700"}`}>{e.title}</p>
            {e.location && <p className="text-xs text-neutral-600">📍 {e.location.label}</p>}
            {e.note && <p className="text-xs text-neutral-500">{e.note}</p>}
            <p className="text-xs text-neutral-400">{formatDateTime(e.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

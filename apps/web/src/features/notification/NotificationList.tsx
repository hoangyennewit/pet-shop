import type { NotificationDto, Role } from "@pet-shop/shared";
import { formatDateTime } from "@/lib/format";

export function notificationHref(n: NotificationDto, role?: Role): string | null {
  if (!n.orderId) return null;
  return role === "admin" ? `/admin/orders?id=${n.orderId}` : `/account/orders/${n.orderId}`;
}

export function NotificationList({ items, onOpen, compact }: { items: NotificationDto[]; onOpen: (n: NotificationDto) => void; compact?: boolean }) {
  return (
    <ul className={compact ? "" : "divide-y rounded-2xl border border-neutral-200"}>
      {items.map((n) => (
        <li key={n.id} className="border-b last:border-0">
          <button
            type="button"
            onClick={() => onOpen(n)}
            className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-brand-cream ${n.read ? "" : "bg-brand-cream/70"}`}
          >
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-brand"}`} aria-label={n.read ? undefined : "Chưa đọc"} />
            <span className="min-w-0">
              <span className={`block text-sm ${n.read ? "font-medium" : "font-bold"}`}>{n.title}</span>
              <span className="block text-xs text-neutral-600">{n.body}</span>
              <span className="mt-0.5 block text-[11px] text-neutral-400">{formatDateTime(n.createdAt)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

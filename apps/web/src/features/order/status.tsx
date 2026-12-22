import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@pet-shop/shared";

export const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "text-amber-600",
  confirmed: "text-sky-600",
  processing: "text-blue-600",
  shipping: "text-brand",
  delivered: "text-emerald-600",
  cancelled: "text-neutral-500",
  refunded: "text-violet-600",
};

const PILL: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-sky-100 text-sky-700",
  processing: "bg-blue-100 text-blue-700",
  shipping: "bg-orange-100 text-orange-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-neutral-200 text-neutral-600",
  refunded: "bg-violet-100 text-violet-700",
};

export const STATUS_TABS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "Tất cả" },
  ...ORDER_STATUSES.map((s) => ({ key: s, label: ORDER_STATUS_LABEL[s] })),
];

export function StatusBadge({ status, pill }: { status: OrderStatus; pill?: boolean }) {
  if (pill) {
    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${STATUS_STYLE[status]}`}>
      <span className="size-2 rounded-full bg-current" aria-hidden="true" />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

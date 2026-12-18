import type { ReactNode } from "react";

export function EmptyState({ icon = "🐾", title, description, action }: { icon?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
      <span className="text-5xl" aria-hidden="true">{icon}</span>
      <p className="text-base font-bold">{title}</p>
      {description && <p className="max-w-md text-sm text-neutral-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

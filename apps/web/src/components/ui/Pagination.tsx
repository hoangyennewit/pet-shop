import { pageWindow } from "./page-window";

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const btn = "flex size-8 items-center justify-center rounded-md border text-sm disabled:opacity-40";
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-center gap-1.5">
      <button type="button" className={`${btn} border-neutral-300`} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước">
        ‹
      </button>
      {pageWindow(page, totalPages).map((p, i) =>
        p === null ? (
          <span key={`gap${i}`} className="px-1 text-neutral-400" aria-hidden="true">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${btn} ${p === page ? "border-brand bg-brand font-bold text-white" : "border-neutral-300 hover:bg-brand-tint"}`}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className={`${btn} border-neutral-300`} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Trang sau">
        ›
      </button>
    </nav>
  );
}

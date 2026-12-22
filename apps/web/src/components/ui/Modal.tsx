"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/** Hộp thoại dùng <dialog> gốc: tự quản lý focus trap, Esc và nền mờ. Chỉ render khi cần mở. */
export function Modal({ title, onClose, children, size = "md" }: { title: string; onClose: () => void; children: ReactNode; size?: "md" | "lg" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    // Sự kiện "close" bắn bất đồng bộ: ở StrictMode (dev), close() của lần cleanup đầu tiên đến sau khi
    // effect thứ hai đã mở lại hộp thoại, nên chỉ coi là đóng thật khi dialog đang không mở.
    const handle = () => {
      if (!d.open) closeRef.current();
    };
    d.addEventListener("close", handle);
    return () => {
      d.removeEventListener("close", handle);
      if (d.open) d.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl p-0 shadow-xl backdrop:bg-black/40 ${size === "lg" ? "max-w-2xl" : "max-w-md"}`}
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="-mt-1 -mr-2 rounded-full px-2 py-1 text-xl leading-none text-neutral-500 hover:bg-neutral-100">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

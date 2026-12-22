"use client";

import { useState } from "react";
import { AdminOrders } from "@/features/admin/AdminOrders";
import { StaffInbox } from "./StaffInbox";

const TABS = [
  { id: "chat", label: "Tư vấn khách" },
  { id: "orders", label: "Xử lý đơn hàng" },
] as const;

export function StaffDesk() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("chat");
  return (
    <>
      <div className="mx-auto flex max-w-[1100px] gap-2 px-4 pt-4" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t.id ? "bg-brand text-white" : "border border-neutral-300"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "chat" ? (
        <StaffInbox />
      ) : (
        <div className="mx-auto max-w-[1100px] px-4 py-4">
          <AdminOrders scope="staff" initialId={null} />
        </div>
      )}
    </>
  );
}

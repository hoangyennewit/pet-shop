"use client";

import type { CustomerDto } from "@pet-shop/shared";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { adminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";

/** Khóa/mở khóa tài khoản khách (có xác nhận). Admin không thể bị khóa. */
export function CustomerStatusButton({ customer, onChanged }: { customer: CustomerDto; onChanged: (c: CustomerDto) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locking = customer.active;

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      onChanged(await adminApi.setCustomerActive(customer.id, !customer.active));
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant={locking ? "danger" : "outline"}
        disabled={customer.role === "admin"}
        title={customer.role === "admin" ? "Không thể khóa tài khoản quản trị" : undefined}
        onClick={() => setOpen(true)}
      >
        {locking ? "Khóa" : "Mở khóa"}
      </Button>
      {open && (
        <Modal title={locking ? "Khóa tài khoản?" : "Mở khóa tài khoản?"} onClose={() => setOpen(false)}>
          <p className="text-sm text-neutral-600">
            {locking
              ? `${customer.fullName} sẽ bị đăng xuất khỏi mọi thiết bị và không thể đăng nhập cho đến khi được mở khóa.`
              : `${customer.fullName} sẽ có thể đăng nhập trở lại.`}
          </p>
          {error && <Alert className="mt-3">{error}</Alert>}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Hủy</Button>
            <Button variant={locking ? "danger" : "primary"} loading={busy} onClick={confirm}>{locking ? "Khóa tài khoản" : "Mở khóa"}</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${active ? "bg-emerald-100 text-emerald-700" : "bg-neutral-200 text-neutral-600"}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {active ? "Hoạt động" : "Tạm khóa"}
    </span>
  );
}

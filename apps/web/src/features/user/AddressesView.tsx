"use client";

import { MAX_ADDRESSES, addressSchema, type AddressDto } from "@pet-shop/shared";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageSpinner } from "@/components/ui/Spinner";
import { addressApi } from "@/lib/api/endpoints";
import { errorMessage, fieldErrorsFromApi, fieldErrorsFromZod, type FieldErrors } from "@/lib/errors";
import { PLACES } from "@/lib/places";
import { useAsync } from "@/lib/use-async";

const AREAS = PLACES.filter((p) => !p.label.startsWith("Kho"));

function AddressForm({ initial, onSaved, onClose }: { initial?: AddressDto; onSaved: () => void; onClose: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const initialArea = initial?.lat != null ? (AREAS.find((p) => p.lat === initial.lat && p.lng === initial.lng)?.label ?? "") : "";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const place = AREAS.find((p) => p.label === fd.get("area"));
    const parsed = addressSchema.safeParse({
      label: String(fd.get("label") ?? "").trim() || "Nhà",
      name: fd.get("name"),
      phone: fd.get("phone"),
      address: fd.get("address"),
      lat: place?.lat,
      lng: place?.lng,
      isDefault: fd.get("isDefault") === "on",
    });
    if (!parsed.success) return setErrors(fieldErrorsFromZod(parsed.error.issues));
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      if (initial) await addressApi.update(initial.id, parsed.data);
      else await addressApi.create(parsed.data);
      onSaved();
    } catch (err) {
      const fe = fieldErrorsFromApi(err);
      if (Object.keys(fe).length) setErrors(fe);
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? "Sửa địa chỉ" : "Thêm địa chỉ mới"} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-3">
        {formError && <Alert>{formError}</Alert>}
        <Input label="Nhãn (Nhà, Cơ quan...)" name="label" defaultValue={initial?.label ?? "Nhà"} maxLength={30} error={errors.label} />
        <Input label="Họ tên người nhận" name="name" required defaultValue={initial?.name} autoComplete="name" error={errors.name} />
        <Input label="Số điện thoại" name="phone" type="tel" required defaultValue={initial?.phone} autoComplete="tel" error={errors.phone} />
        <Input label="Địa chỉ" name="address" required defaultValue={initial?.address} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" error={errors.address} />
        <Select label="Khu vực (để hiển thị bản đồ theo dõi)" name="area" className="w-full" defaultValue={initialArea}>
          <option value="">Không chọn</option>
          {AREAS.map((p) => (
            <option key={p.label} value={p.label}>{p.label.replace("Bưu cục ", "Gần ")}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" defaultChecked={initial?.isDefault} className="accent-[#ff6f0a]" /> Đặt làm địa chỉ mặc định
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={busy}>Lưu địa chỉ</Button>
        </div>
      </form>
    </Modal>
  );
}

export function AddressesView() {
  const { data, error, reload } = useAsync((signal) => addressApi.list({ signal }), "addresses");
  const [editing, setEditing] = useState<AddressDto | "new" | null>(null);
  const [deleting, setDeleting] = useState<AddressDto | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      reload();
      return true;
    } catch (e) {
      setActionError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý địa chỉ</h1>
          <p className="text-sm text-neutral-500">Tối đa {MAX_ADDRESSES} địa chỉ giao hàng. Địa chỉ mặc định sẽ được điền sẵn khi thanh toán.</p>
        </div>
        <Button onClick={() => setEditing("new")} disabled={!data || data.length >= MAX_ADDRESSES}>+ Thêm địa chỉ</Button>
      </div>

      {actionError && <Alert className="mt-4">{actionError}</Alert>}
      {error !== undefined && !data && <Alert className="mt-4">{errorMessage(error)}</Alert>}
      {!data && error === undefined && <PageSpinner />}
      {data && data.length === 0 && (
        <div className="mt-6">
          <EmptyState icon="📍" title="Bạn chưa lưu địa chỉ nào" />
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="mt-5 space-y-3">
          {data.map((a) => (
            <li key={a.id} className="rounded-2xl border border-neutral-300 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {a.name} <span className="font-normal text-neutral-500">· {a.phone}</span>
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs">{a.label}</span>
                    {a.isDefault && <span className="rounded-full bg-brand-tint px-2 py-0.5 text-xs text-brand">Mặc định</span>}
                  </p>
                  <p className="mt-1 text-sm text-neutral-700">{a.address}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!a.isDefault && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => addressApi.setDefault(a.id))}>Đặt mặc định</Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => setEditing(a)}>Sửa</Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleting(a)}>Xóa</Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AddressForm
          initial={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {deleting && (
        <Modal title="Xóa địa chỉ?" onClose={() => setDeleting(null)}>
          <p className="text-sm text-neutral-600">{deleting.address}</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Hủy</Button>
            <Button variant="danger" loading={busy} onClick={async () => (await run(() => addressApi.remove(deleting.id))) && setDeleting(null)}>Xóa địa chỉ</Button>
          </div>
        </Modal>
      )}
    </section>
  );
}

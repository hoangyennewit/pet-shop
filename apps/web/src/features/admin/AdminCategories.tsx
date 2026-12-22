"use client";

import { categoryInputSchema, type CategoryDto } from "@pet-shop/shared";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { PageSpinner } from "@/components/ui/Spinner";
import { categoryAdminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { useAsync } from "@/lib/use-async";
import { TermManager } from "./TermManager";

const EMPTY = { name: "", emoji: "🐾", description: "", parentId: "", active: true };

export function AdminCategories() {
  const { data, error, loading, reload } = useAsync((signal) => categoryAdminApi.list({ signal }), "categories");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const reset = () => {
    setEditing(null);
    setForm(EMPTY);
  };

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      reset();
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = categoryInputSchema.safeParse({ ...form, parentId: form.parentId || null });
    if (!parsed.success) return setActionError(parsed.error.issues[0].message);
    void run(() => (editing ? categoryAdminApi.update(editing, parsed.data) : categoryAdminApi.create(parsed.data)));
  }

  const edit = (c: CategoryDto) => {
    setEditing(c.id);
    setForm({ name: c.name, emoji: c.emoji, description: c.description, parentId: c.parentId ?? "", active: c.active });
    setActionError(null);
  };

  const field = (key: "name" | "emoji" | "description") => ({ value: form[key], onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Quản lý danh mục</h1>
      {actionError && <Alert>{actionError}</Alert>}

      <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-neutral-200 bg-white p-4 md:grid-cols-[2fr_1fr_3fr_auto] md:items-end">
        <Input label="Tên danh mục" required maxLength={100} {...field("name")} />
        <Input label="Biểu tượng" required maxLength={16} {...field("emoji")} />
        <Input label="Mô tả" maxLength={300} {...field("description")} />
        <Select label="Danh mục cha" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
          <option value="">Không có</option>
          {data?.filter((c) => !c.parentId && c.id !== editing).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 py-2.5 text-sm">
          <input type="checkbox" className="accent-[#ff6f0a]" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Hiển thị
        </label>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>{editing ? "Lưu" : "Thêm"}</Button>
          {editing && <Button type="button" variant="outline" onClick={reset}>Hủy</Button>}
        </div>
      </form>

      {loading && !data ? (
        <PageSpinner />
      ) : error ? (
        <Alert>{errorMessage(error)}</Alert>
      ) : (
        <ul className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200 bg-white">
          {data?.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span aria-hidden="true" className="text-2xl">{c.emoji}</span>
              <div className="mr-auto">
                <p className="text-sm font-bold">
                  {c.parentId && <span className="text-neutral-400">{data.find((p) => p.id === c.parentId)?.name} › </span>}
                  {c.name}
                  {!c.active && <span className="ml-2 rounded-full bg-neutral-200 px-2 text-xs font-semibold">Đang ẩn</span>}
                </p>
                <p className="text-xs text-neutral-500">{c.description}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => edit(c)}>Sửa</Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => void run(() => categoryAdminApi.remove(c.id))}>Xóa</Button>
            </li>
          ))}
        </ul>
      )}

      <TermManager />
    </div>
  );
}

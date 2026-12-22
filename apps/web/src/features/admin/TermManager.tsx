"use client";

import { TERM_KIND_LABEL, TERM_KINDS, type TermKind } from "@pet-shop/shared";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { termAdminApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { useAsync } from "@/lib/use-async";

/** Thương hiệu, độ tuổi và nhu cầu dùng cho bộ lọc sản phẩm. */
export function TermManager() {
  const { data, error, reload } = useAsync((signal) => termAdminApi.list({ signal }), "terms");
  const [kind, setKind] = useState<TermKind>("brand");
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
      setName("");
      setEditing(null);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    void run(() => (editing ? termAdminApi.rename(editing, name.trim()) : termAdminApi.create({ kind, name: name.trim() })));
  }

  const items = data?.filter((t) => t.kind === kind) ?? [];

  return (
    <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="font-bold">Thuộc tính sản phẩm</h2>
      <div className="flex flex-wrap gap-2">
        {TERM_KINDS.map((k) => (
          <Button key={k} type="button" size="sm" variant={k === kind ? "primary" : "outline"} onClick={() => { setKind(k); setEditing(null); setName(""); }}>
            {TERM_KIND_LABEL[k]}
          </Button>
        ))}
      </div>
      {(actionError || error !== undefined) && <Alert>{actionError ?? errorMessage(error)}</Alert>}
      <form onSubmit={submit} className="flex items-end gap-2">
        <Input label={`Tên ${TERM_KIND_LABEL[kind].toLowerCase()}`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit">{editing ? "Lưu tên" : "Thêm mục"}</Button>
      </form>
      <ul className="divide-y divide-neutral-100">
        {items.map((t) => (
          <li key={t.id} className="flex items-center gap-2 py-2 text-sm">
            <span className="mr-auto">{t.name}</span>
            <Button size="sm" variant="ghost" onClick={() => { setEditing(t.id); setName(t.name); }}>Đổi tên</Button>
            <Button size="sm" variant="ghost" onClick={() => void run(() => termAdminApi.remove(t.id))}>Gỡ</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { ProductImage } from "@/components/ui/ProductImage";
import type { AdminProductDto } from "@pet-shop/shared";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { adminApi } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { useDebounced } from "./useDebounced";

export function AdminProducts() {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [species, setSpecies] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(input.trim());
  const { data, error, loading, reload } = useAsync(
    (signal) => adminApi.products({ q: q || undefined, status: status || undefined, species: species || undefined, type: type || undefined, page, pageSize: 10 }, { signal }),
    `${q}:${status}:${species}:${type}:${page}`,
  );
  const [deleting, setDeleting] = useState<AdminProductDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [hideOffer, setHideOffer] = useState(false);

  async function toggle(p: AdminProductDto) {
    setActionError(null);
    try {
      await adminApi.updateProduct(p.id, { active: !p.active });
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  async function remove(p: AdminProductDto) {
    setBusy(true);
    setActionError(null);
    setHideOffer(false);
    try {
      await adminApi.deleteProduct(p.id);
      setDeleting(null);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
      setHideOffer(isApiError(e, "PRODUCT_HAS_ORDERS"));
    } finally {
      setBusy(false);
    }
  }

  const filter = (setter: (v: string) => void) => (e: { target: { value: string } }) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý sản phẩm</h1>
          <p className="text-sm text-neutral-500">Thêm, chỉnh sửa, ẩn/hiện sản phẩm và dịch vụ</p>
        </div>
        <ButtonLink href="/admin/products/new">+ Thêm sản phẩm</ButtonLink>
      </div>
      <div className="rounded-2xl border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <label htmlFor="prod-search" className="sr-only">Tìm sản phẩm</label>
            <input
              id="prod-search"
              type="search"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo tên, thương hiệu..."
              className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-brand"
            />
          </div>
          <Select label="Trạng thái" hideLabel value={status} onChange={filter(setStatus)}>
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang bán</option>
            <option value="inactive">Đang ẩn</option>
          </Select>
          <Select label="Loài" hideLabel value={species} onChange={filter(setSpecies)}>
            <option value="">Chó &amp; mèo</option>
            <option value="dog">Chó</option>
            <option value="cat">Mèo</option>
          </Select>
          <Select label="Loại" hideLabel value={type} onChange={filter(setType)}>
            <option value="">Sản phẩm &amp; dịch vụ</option>
            <option value="product">Sản phẩm</option>
            <option value="service">Dịch vụ</option>
          </Select>
        </div>

        {actionError && !deleting && <Alert className="mt-4">{actionError}</Alert>}
        {error !== undefined && !data && <Alert className="mt-4">{errorMessage(error)}</Alert>}
        {!data && error === undefined && <PageSpinner />}
        {data && data.items.length === 0 && <EmptyState icon="📦" title="Không có sản phẩm phù hợp" />}
        {data && data.items.length > 0 && (
          <div className={`mt-4 overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">Danh sách sản phẩm</caption>
              <thead className="bg-neutral-50 text-xs text-neutral-600">
                <tr>
                  {["Sản phẩm", "Danh mục", "Loại", "Giá từ", "Tồn kho", "Trạng thái", "Thao tác"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-3">
                      <Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-brand hover:underline">
                        <ProductImage src={p.images[0]} emoji={p.emoji} alt="" className="mr-2 inline-flex size-9 rounded-md align-middle [&_span]:text-base" />
                        {p.name}
                      </Link>
                      <p className="text-xs text-neutral-500">{p.brand} · {p.species === "dog" ? "Chó" : "Mèo"}</p>
                    </td>
                    <td className="px-3 py-3">{p.category.name}</td>
                    <td className="px-3 py-3">{p.type === "service" ? "Dịch vụ" : "Sản phẩm"}</td>
                    <td className="px-3 py-3">{formatVND(p.minPrice)}</td>
                    <td className="px-3 py-3">{p.totalStock ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.active ? "bg-emerald-100 text-emerald-700" : "bg-neutral-200 text-neutral-600"}`}>
                        {p.active ? "Đang bán" : "Đang ẩn"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <ButtonLink href={`/admin/products/${p.id}`} size="sm" variant="outline">Sửa</ButtonLink>
                        <Button size="sm" variant="outline" onClick={() => toggle(p)}>{p.active ? "Ẩn" : "Hiện"}</Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setActionError(null);
                            setHideOffer(false);
                            setDeleting(p);
                          }}
                        >
                          Xóa
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-600">
            <span>Tổng cộng <strong>{data.total}</strong> sản phẩm</span>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </div>
        )}
      </div>

      {deleting && (
        <Modal title="Xóa sản phẩm?" onClose={() => setDeleting(null)}>
          <p className="text-sm text-neutral-600">
            «{deleting.name}» sẽ bị xóa vĩnh viễn cùng các phân loại. Sản phẩm đã có trong đơn hàng không thể xóa, hãy dùng nút Ẩn.
          </p>
          {actionError && <Alert className="mt-3">{actionError}</Alert>}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Hủy</Button>
            {hideOffer && deleting.active && (
              <Button
                variant="outline"
                onClick={async () => {
                  await toggle(deleting);
                  setDeleting(null);
                }}
              >
                Ẩn sản phẩm
              </Button>
            )}
            <Button variant="danger" loading={busy} onClick={() => remove(deleting)}>Xóa sản phẩm</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

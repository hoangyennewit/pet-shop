"use client";

import { createProductSchema, type AdminProductDto, type CategoryDto, type ProductType, type Species } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { PageSpinner } from "@/components/ui/Spinner";
import { adminApi, categoryAdminApi, facetApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { pathErrors } from "@/lib/path-errors";
import { useAsync } from "@/lib/use-async";

type VariantRow = { key: number; id?: string; label: string; price: string; oldPrice: string; stock: string };
type SectionRow = { key: number; title: string; body: string };

let seq = 0;
const num = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(/[.,\s]/g, "")));

type Facets = { brands: string[]; ageStages: string[]; usageNeeds: string[] };

function Form({ product, categories, facets, onSaved }: { product?: AdminProductDto; categories: CategoryDto[]; facets: Facets; onSaved: () => void }) {
  const router = useRouter();
  const [ageStage, setAgeStage] = useState(product?.ageStage ?? "");
  const [usageNeed, setUsageNeed] = useState(product?.usageNeed ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [type, setType] = useState<ProductType>(product?.type ?? "product");
  const [species, setSpecies] = useState<Species>(product?.species ?? "dog");
  const [categoryId, setCategoryId] = useState(product?.category.id ?? categories[0]?.id ?? "");
  const [emoji, setEmoji] = useState(product?.emoji ?? "🐾");
  const [images, setImages] = useState((product?.images ?? []).join("\n"));
  const [active, setActive] = useState(product?.active ?? true);
  const [variants, setVariants] = useState<VariantRow[]>(
    product
      ? product.variants.map((v) => ({ key: ++seq, id: v.id, label: v.label, price: String(v.price), oldPrice: v.oldPrice ? String(v.oldPrice) : "", stock: v.stock === null ? "" : String(v.stock) }))
      : [{ key: ++seq, label: "", price: "", oldPrice: "", stock: "0" }],
  );
  const [sections, setSections] = useState<SectionRow[]>((product?.sections ?? []).map((s) => ({ key: ++seq, ...s })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setVariant = (key: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  const setSection = (key: number, patch: Partial<SectionRow>) => setSections((ss) => ss.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      name,
      brand,
      type,
      species,
      categoryId,
      ageStage: ageStage || null,
      usageNeed: usageNeed || null,
      emoji,
      images: images.split("\n").map((s) => s.trim()).filter(Boolean),
      active,
      sections: sections.map((s) => ({ title: s.title, body: s.body })),
      variants: variants.map((v) => ({ id: v.id, label: v.label, price: num(v.price), oldPrice: num(v.oldPrice), stock: num(v.stock) })),
    };
    const parsed = createProductSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(pathErrors(parsed.error.issues));
      setFormError("Vui lòng kiểm tra lại các trường được đánh dấu.");
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      // Gửi dữ liệu đã chuẩn hoá nhưng giữ id phân loại để cập nhật tại chỗ.
      const body = { ...parsed.data, variants: parsed.data.variants.map((v, i) => ({ ...v, id: variants[i]!.id })) };
      if (product) await adminApi.updateProduct(product.id, body);
      else await adminApi.createProduct(body);
      onSaved();
      router.push("/admin/products");
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-sm font-semibold text-brand hover:underline">← Danh sách sản phẩm</Link>
          <h1 className="text-2xl font-bold">{product ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h1>
        </div>
        <Button type="submit" loading={busy}>{product ? "Lưu thay đổi" : "Tạo sản phẩm"}</Button>
      </div>
      {formError && <Alert>{formError}</Alert>}

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="font-bold">Thông tin chung</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Tên sản phẩm" required value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <Input label="Thương hiệu / đơn vị" required list="pf-brands" value={brand} onChange={(e) => setBrand(e.target.value)} error={errors.brand} />
          <Select label="Loại" className="w-full" value={type} onChange={(e) => setType(e.target.value as ProductType)}>
            <option value="product">Sản phẩm</option>
            <option value="service">Dịch vụ</option>
          </Select>
          <Select label="Dành cho" className="w-full" value={species} onChange={(e) => setSpecies(e.target.value as Species)}>
            <option value="dog">Chó</option>
            <option value="cat">Mèo</option>
          </Select>
          <Select label="Danh mục" className="w-full" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
            ))}
          </Select>
          <datalist id="pf-brands">
            {facets.brands.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <Select label="Độ tuổi" className="w-full" value={ageStage} onChange={(e) => setAgeStage(e.target.value)}>
            <option value="">Mọi độ tuổi</option>
            {facets.ageStages.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </Select>
          <Select label="Nhu cầu" className="w-full" value={usageNeed} onChange={(e) => setUsageNeed(e.target.value)}>
            <option value="">Không phân loại</option>
            {facets.usageNeeds.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>
          <Input label="Biểu tượng (emoji)" value={emoji} maxLength={16} onChange={(e) => setEmoji(e.target.value)} error={errors.emoji} />
        </div>
        <div>
          <label htmlFor="pf-images" className="mb-1 block text-sm font-semibold">Ảnh (mỗi dòng một URL, tối đa 8)</label>
          <textarea id="pf-images" rows={3} value={images} onChange={(e) => setImages(e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-brand" />
          {Object.entries(errors).filter(([k]) => k.startsWith("images")).map(([k, m]) => (
            <p key={k} role="alert" className="mt-1 text-xs text-red-600">{m}</p>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[#ff6f0a]" /> Hiển thị công khai (đang bán)
        </label>
      </section>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Phân loại &amp; giá</h2>
          <Button size="sm" variant="outline" disabled={variants.length >= 20} onClick={() => setVariants((v) => [...v, { key: ++seq, label: "", price: "", oldPrice: "", stock: type === "service" ? "" : "0" }])}>+ Thêm phân loại</Button>
        </div>
        {errors.variants && <p role="alert" className="text-xs text-red-600">{errors.variants}</p>}
        {variants.map((v, i) => (
          <div key={v.key} className="grid items-start gap-3 rounded-xl border border-neutral-200 p-3 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
            <Input label="Tên phân loại" value={v.label} onChange={(e) => setVariant(v.key, { label: e.target.value })} error={errors[`variants.${i}.label`]} />
            <Input label="Giá (₫)" inputMode="numeric" value={v.price} onChange={(e) => setVariant(v.key, { price: e.target.value })} error={errors[`variants.${i}.price`]} />
            <Input label="Giá gốc (₫)" inputMode="numeric" value={v.oldPrice} onChange={(e) => setVariant(v.key, { oldPrice: e.target.value })} error={errors[`variants.${i}.oldPrice`] ?? errors[`variants.${i}`]} />
            <Input label={type === "service" ? "Số lượng (trống = không giới hạn)" : "Tồn kho"} inputMode="numeric" value={v.stock} onChange={(e) => setVariant(v.key, { stock: e.target.value })} error={errors[`variants.${i}.stock`]} />
            <Button className="mt-6" size="sm" variant="danger" disabled={variants.length === 1} onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))} aria-label={`Xóa phân loại ${i + 1}`}>Xóa</Button>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Mô tả chi tiết</h2>
          <Button size="sm" variant="outline" disabled={sections.length >= 10} onClick={() => setSections((s) => [...s, { key: ++seq, title: "", body: "" }])}>+ Thêm mục</Button>
        </div>
        {sections.length === 0 && <p className="text-sm text-neutral-500">Chưa có mục mô tả nào (ví dụ: Thông tin sản phẩm, Hướng dẫn sử dụng).</p>}
        {sections.map((s, i) => (
          <div key={s.key} className="space-y-2 rounded-xl border border-neutral-200 p-3">
            <Input label="Tiêu đề" value={s.title} onChange={(e) => setSection(s.key, { title: e.target.value })} error={errors[`sections.${i}.title`]} />
            <div>
              <label htmlFor={`sec-${s.key}`} className="mb-1 block text-sm font-semibold">Nội dung</label>
              <textarea id={`sec-${s.key}`} rows={3} value={s.body} onChange={(e) => setSection(s.key, { body: e.target.value })} className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-brand" />
              {errors[`sections.${i}.body`] && <p role="alert" className="mt-1 text-xs text-red-600">{errors[`sections.${i}.body`]}</p>}
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSections((ss) => ss.filter((x) => x.key !== s.key))}>Xóa mục</Button>
          </div>
        ))}
      </section>
    </form>
  );
}

export function ProductForm({ id }: { id?: string }) {
  // Next giữ trang ẩn trong bộ nhớ: đổi key sau khi lưu để lần mở sau không còn dữ liệu cũ.
  const [formKey, setFormKey] = useState(0);
  const cats = useAsync((signal) => categoryAdminApi.list({ signal }), "pf-cats");
  const facets = useAsync((signal) => facetApi.get({ signal }), "pf-facets");
  const prod = useAsync((signal) => (id ? adminApi.product(id, { signal }) : Promise.resolve(undefined)), `pf-${id ?? "new"}`);
  const error = cats.error ?? prod.error ?? facets.error;
  if (error !== undefined) return <Alert>{errorMessage(error)}</Alert>;
  if (!cats.data || !facets.data || prod.loading) return <PageSpinner />;
  return <Form key={formKey} product={prod.data} categories={cats.data} facets={facets.data} onSaved={() => setFormKey((k) => k + 1)} />;
}

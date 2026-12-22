import { notFound } from "next/navigation";
import { CategoryTile } from "./CategoryTile";
import { CatalogFilters } from "./CatalogFilters";
import { ProductListing } from "./ProductListing";
import { getCategories, getFacets, getProducts } from "../server";
import { buildShopUrl, isSpecies, SHOP_EXTRA_KEYS, SPECIES_INFO, type ShopFilters } from "../lib";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const PAGE_SIZE = 12;

/** Server component dùng chung cho /shop, /shop/[species], /shop/[species]/[category]. */
export async function CatalogView({ species, category, searchParams }: { species?: string; category?: string; searchParams: Promise<SP> }) {
  const sp = await searchParams;
  if (species && !isSpecies(species)) notFound();
  const categories = await getCategories();
  const categorySlug = category ?? one(sp.category);
  const cat = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;
  if (category && !cat) notFound();

  const type = one(sp.type) === "product" || one(sp.type) === "service" ? one(sp.type) : undefined;
  const sort = ["price_asc", "price_desc", "popular"].includes(one(sp.sort) ?? "") ? one(sp.sort) : undefined;
  const q = one(sp.q)?.trim().slice(0, 100) || undefined;
  // Tham số sai định dạng bị bỏ qua thay vì làm API trả lỗi 400.
  const extra: ShopFilters = {};
  for (const key of SHOP_EXTRA_KEYS) {
    const v = one(sp[key])?.trim().slice(0, 100);
    if (!v) continue;
    if ((key === "minPrice" || key === "maxPrice") && !/^\d{1,9}$/.test(v)) continue;
    if (key === "inStock" && v !== "true") continue;
    if ((key === "ageStage" || key === "usageNeed") && v.length > 60) continue;
    extra[key] = v;
  }
  const filters: ShopFilters = { species, category: cat?.slug, type, q, sort, ...extra };
  const query = { species, category: cat?.slug, type, q, sort, ...extra, pageSize: PAGE_SIZE };
  const facets = await getFacets();
  const initial = await getProducts({ ...query, page: 1 });

  const speciesName = species && isSpecies(species) ? SPECIES_INFO[species].name.toLowerCase() : null;
  const title = q
    ? `Kết quả cho “${q}”`
    : cat
      ? `${cat.name}${speciesName ? ` cho ${speciesName}` : ""}`
      : speciesName
        ? `Đồ dùng cho ${speciesName}`
        : "Cửa hàng trực tuyến";

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      {cat && <p className="mt-2 max-w-4xl text-sm leading-6 text-neutral-700">{cat.description}</p>}

      {!q && !cat && (
        <div className="my-10 flex flex-wrap justify-center gap-10 sm:gap-24">
          {species && speciesName ? (
            categories.map((c) => <CategoryTile key={c.id} href={buildShopUrl({ species, category: c.slug })} emoji={c.emoji} label={c.name} />)
          ) : (
            (Object.keys(SPECIES_INFO) as (keyof typeof SPECIES_INFO)[]).map((s) => (
              <CategoryTile key={s} href={buildShopUrl({ species: s })} emoji={SPECIES_INFO[s].emoji} label={`Dành cho ${SPECIES_INFO[s].name.toLowerCase()}`} />
            ))
          )}
        </div>
      )}

      <div className="mt-6 mb-6">
        <CatalogFilters categories={categories} facets={facets} current={filters} />
      </div>
      <ProductListing key={JSON.stringify(query)} initial={initial} query={query} />
    </div>
  );
}

import { notFound } from "next/navigation";
import { SearchProductListing } from "@/features/search/SearchProductListing";
import type { SearchProductsOptions } from "@/features/search/api";
import { CategoryTile } from "./CategoryTile";
import { CatalogFilters } from "./CatalogFilters";
import { ProductListing } from "./ProductListing";
import { getCategories, getProducts, getSearchProducts } from "../server";
import { buildShopUrl, isSpecies, SPECIES_INFO, type ShopFilters } from "../lib";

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
  const sortValue = one(sp.sort);
  const sort = sortValue === "price_asc" || sortValue === "price_desc" ? sortValue : undefined;
  const searchSort: SearchProductsOptions["sortBy"] =
    sortValue === "price_asc" || sortValue === "price_desc" || sortValue === "newest"
    ? sortValue
    : "relevance";
  const q = one(sp.q)?.trim().slice(0, 100) || undefined;
  const filters: ShopFilters = { species, category: cat?.slug, type, q, sort };
  const query = { species, category: cat?.slug, type, q, sort, pageSize: PAGE_SIZE };
  const searchOptions = {
    page: 1,
    limit: PAGE_SIZE,
    categorySlug: cat?.slug,
    petTypeSlug: species,
    sortBy: searchSort,
  };
  const initialSearch = q ? await getSearchProducts(q, searchOptions) : null;
  const initial = initialSearch ? null : await getProducts({ ...query, page: 1 });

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
        <CatalogFilters categories={categories} current={filters} />
      </div>
      {initialSearch ? (
        <SearchProductListing key={JSON.stringify({ q, searchOptions })} initial={initialSearch} options={searchOptions} />
      ) : (
        initial && <ProductListing key={JSON.stringify(query)} initial={initial} query={query} />
      )}
    </div>
  );
}

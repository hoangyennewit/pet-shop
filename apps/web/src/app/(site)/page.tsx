import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { CatalogFilters } from "@/features/catalog/components/CatalogFilters";
import { ProductListing } from "@/features/catalog/components/ProductListing";
import { buildShopUrl, SPECIES_INFO } from "@/features/catalog/lib";
import { SHOP_PAGE_SIZE } from "@/features/catalog/lib";
import { getCategories, getFacets, getProducts } from "@/features/catalog/server";
import { BannerCarousel } from "@/features/home/BannerCarousel";
import { QuickFinder } from "@/features/home/QuickFinder";
import { Recommendations } from "@/features/home/Recommendations";

export const metadata = { title: "PawJoy | Cửa hàng thú cưng" };

async function Catalog() {
  // Chỉ lấy dữ liệu khi có request: lúc build (kể cả build Docker) API chưa chạy.
  await connection();
  const query = { pageSize: SHOP_PAGE_SIZE };
  const [categories, products, facets] = await Promise.all([getCategories(), getProducts({ ...query, page: 1 }), getFacets()]);
  return (
    <>
      <QuickFinder categories={categories} ageStages={facets.ageStages} usageNeeds={facets.usageNeeds} />

      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-brand">Mua theo danh mục</h2>
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={buildShopUrl({ category: c.slug })} className="group flex flex-col items-center gap-2 text-center">
                <span className="flex size-24 items-center justify-center rounded-full bg-brand-tint text-4xl transition group-hover:scale-105">
                  <span aria-hidden="true">{c.emoji}</span>
                </span>
                <span className="text-sm font-bold group-hover:text-brand">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          {Object.entries(SPECIES_INFO).map(([species, s]) => (
            <ButtonLink key={species} href={buildShopUrl({ species })} variant="outline">
              {s.emoji} Xem tất cả cho {s.name.toLowerCase()}
            </ButtonLink>
          ))}
        </div>
      </section>

      {/* Cùng bộ lọc, lưới sản phẩm và truy vấn với trang /shop để hai trang không bao giờ lệch nhau. */}
      <section id="featured" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold text-brand">Cửa hàng trực tuyến</h2>
          <ButtonLink href="/shop" variant="outline">Mở trang cửa hàng</ButtonLink>
        </div>
        <CatalogFilters categories={categories} facets={facets} current={{}} />
        <ProductListing initial={products} query={query} />
      </section>
    </>
  );
}

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
      <BannerCarousel />

      <section className="grid items-center gap-6 rounded-3xl bg-brand px-6 py-10 pb-16 text-white sm:px-12 md:grid-cols-[1fr_auto]">
        <div>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">Mọi điều tốt nhất cho Boss yêu của bạn</h1>
          <p className="mt-3 max-w-lg text-sm sm:text-base">Chọn đúng thức ăn, đồ chơi và phụ kiện cho chó mèo chỉ trong vài giây.</p>
        </div>
        <Image src="/illustrations/dog-cat.png" alt="Chó và mèo PawJoy" width={224} height={224} loading="eager" className="mx-auto size-56 rounded-full border-4 border-white/30 object-cover" />
      </section>

      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <Catalog />
      </Suspense>

      <Recommendations />
    </div>
  );
}

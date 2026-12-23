// import Link from "next/link";
// import { notFound } from "next/navigation";
// import { Suspense } from "react";
// import { ProductGridSkeleton, Skeleton } from "@/components/ui/Skeleton";
// import { ProductCard } from "@/features/catalog/components/ProductCard";
// import { ProductPurchase } from "@/features/catalog/components/ProductPurchase";
// import { SPECIES_INFO } from "@/features/catalog/lib";
// import { getProduct, getRelated } from "@/features/catalog/server";

// export const metadata = { title: "Chi tiết sản phẩm | PawJoy" };

// export default function ProductPage(props: PageProps<"/products/[slug]">) {
//   return (
//     <Suspense fallback={<ProductFallback />}>
//       {props.params.then(({ slug }) => (
//         <ProductContent slug={slug} />
//       ))}
//     </Suspense>
//   );
// }

// function ProductFallback() {
//   return (
//     <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
//       <Skeleton className="h-4 w-64" />
//       <Skeleton className="h-96 w-full" />
//     </div>
//   );
// }

// async function ProductContent({ slug }: { slug: string }) {
//   const product = await getProduct(slug);
//   if (!product) notFound();
//   return (
//     <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
//       <nav aria-label="Đường dẫn" className="text-xs text-neutral-500">
//         <Link href="/shop" className="hover:text-brand">Cửa hàng</Link> /{" "}
//         <Link href={`/shop/${product.species}`} className="hover:text-brand">{SPECIES_INFO[product.species].name}</Link> /{" "}
//         <Link href={`/shop/${product.species}/${product.category.slug}`} className="hover:text-brand">{product.category.name}</Link>
//       </nav>
//       <ProductPurchase product={product} />
//       {product.sections.length > 0 && (
//         <section className="space-y-5 rounded-2xl border border-neutral-200 p-6">
//           {product.sections.map((s) => (
//             <div key={s.title}>
//               <h2 className="text-lg font-bold">{s.title}</h2>
//               <p className="mt-2 text-sm leading-6 whitespace-pre-line text-neutral-700">{s.body}</p>
//             </div>
//           ))}
//         </section>
//       )}
//       <Suspense fallback={<ProductGridSkeleton count={4} />}>
//         <Related slug={slug} />
//       </Suspense>
//     </div>
//   );
// }

// async function Related({ slug }: { slug: string }) {
//   const related = await getRelated(slug);
//   if (related.length === 0) return null;
//   return (
//     <section>
//       <h2 className="mb-4 text-lg font-bold">Sản phẩm liên quan</h2>
//       <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
//         {related.slice(0, 4).map((p) => (
//           <ProductCard key={p.id} product={p} />
//         ))}
//       </div>
//     </section>
//   );
// }

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { ProductCard } from "@/features/catalog/components/ProductCard";
import { ProductPurchase } from "@/features/catalog/components/ProductPurchase";
import { ProductReviews } from "@/features/catalog/components/ProductReviews";
import { SPECIES_INFO } from "@/features/catalog/lib";
import { getProduct, getRelated } from "@/features/catalog/server";

export const metadata = { title: "Chi tiết sản phẩm | PawJoy" };

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductFallback />}>
      {props.params.then(({ slug }) => (
        <ProductContent slug={slug} />
      ))}
    </Suspense>
  );
}

function ProductFallback() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
      <Skeleton className="h-4 w-64" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

async function ProductContent({ slug }: { slug: string }) {
  const product = await getProduct(slug);
  if (!product) notFound();
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
      <nav aria-label="Đường dẫn" className="text-xs text-neutral-500">
        <Link href="/shop" className="hover:text-brand">Cửa hàng</Link> /{" "}
        <Link href={`/shop/${product.species}`} className="hover:text-brand">{SPECIES_INFO[product.species].name}</Link> /{" "}
        <Link href={`/shop/${product.species}/${product.category.slug}`} className="hover:text-brand">{product.category.name}</Link>
      </nav>
      <ProductPurchase product={product} />
      {product.sections.length > 0 && (
        <section className="space-y-5 rounded-2xl border border-neutral-200 p-6">
          {product.sections.map((s) => (
            <div key={s.title}>
              <h2 className="text-lg font-bold">{s.title}</h2>
              <p className="mt-2 text-sm leading-6 whitespace-pre-line text-neutral-700">{s.body}</p>
            </div>
          ))}
        </section>
      )}
      <ProductReviews productId={product.id} />
      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <Related slug={slug} />
      </Suspense>
    </div>
  );
}

async function Related({ slug }: { slug: string }) {
  const related = await getRelated(slug);
  if (related.length === 0) return null;
  return (
    <section>
      <h2 className="mb-4 text-lg font-bold">Sản phẩm liên quan</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {related.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

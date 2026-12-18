import { Suspense } from "react";
import { CatalogFallback } from "@/features/catalog/components/CatalogFallback";
import { CatalogView } from "@/features/catalog/components/CatalogView";

export const metadata = { title: "Cửa hàng trực tuyến | PawJoy" };

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <CatalogView searchParams={props.searchParams} />
    </Suspense>
  );
}

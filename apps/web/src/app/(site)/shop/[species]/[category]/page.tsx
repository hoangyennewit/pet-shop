import { Suspense } from "react";
import { CatalogFallback } from "@/features/catalog/components/CatalogFallback";
import { CatalogView } from "@/features/catalog/components/CatalogView";

export const metadata = { title: "Danh mục | PawJoy" };

export default function CategoryPage(props: PageProps<"/shop/[species]/[category]">) {
  return (
    <Suspense fallback={<CatalogFallback />}>
      {props.params.then(({ species, category }) => (
        <CatalogView species={species} category={category} searchParams={props.searchParams} />
      ))}
    </Suspense>
  );
}

import { Suspense } from "react";
import { CatalogFallback } from "@/features/catalog/components/CatalogFallback";
import { CatalogView } from "@/features/catalog/components/CatalogView";

export const metadata = { title: "Cửa hàng | PawJoy" };

export default function SpeciesPage(props: PageProps<"/shop/[species]">) {
  return (
    <Suspense fallback={<CatalogFallback />}>
      {props.params.then(({ species }) => (
        <CatalogView species={species} searchParams={props.searchParams} />
      ))}
    </Suspense>
  );
}

import { ProductGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export function CatalogFallback() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="mt-8 mb-6 h-28 w-full" />
      <ProductGridSkeleton />
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-neutral-200/70 ${className}`} />;
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-5 md:grid-cols-4" role="status" aria-label="Đang tải sản phẩm">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-lg border border-neutral-200 p-2.5">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
          <Skeleton className="mx-auto mt-4 h-5 w-1/2" />
          <Skeleton className="mt-3 h-9 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

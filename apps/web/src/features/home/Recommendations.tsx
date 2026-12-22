"use client";

import { useAuth } from "@/features/auth/AuthProvider";
import { ProductCard } from "@/features/catalog/components/ProductCard";
import { recommendationApi } from "@/lib/api/endpoints";
import { useAsync } from "@/lib/use-async";

export function Recommendations() {
  const { user } = useAuth();
  const { data } = useAsync((signal) => (user ? recommendationApi.list({ signal }) : Promise.resolve([])), `rec-${user?.id ?? ""}`);
  if (!user || !data?.length) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-extrabold text-brand">Gợi ý cho bạn</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {data.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

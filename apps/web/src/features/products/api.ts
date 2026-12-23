import type { ProductDto } from "@pet-shop/shared";
import { catalogApi } from "@/lib/api/endpoints";

export async function getProducts(
  signal?: AbortSignal,
): Promise<ProductDto[]> {
  const products: ProductDto[] = [];
  const pageSize = 100;
  let page = 1;
  let totalPages = 1;

  do {
    const result = await catalogApi.products(
      { page, pageSize },
      { signal },
    );
    products.push(...result.items);
    totalPages = result.totalPages;
    page += 1;
  } while (page <= totalPages);

  return products;
}

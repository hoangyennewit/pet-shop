import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { ProductForm } from "@/features/admin/ProductForm";

export const metadata = { title: "Sửa sản phẩm | Quản trị PawJoy" };

export default function Page(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      {props.params.then((p) => (
        <ProductForm id={p.id} />
      ))}
    </Suspense>
  );
}

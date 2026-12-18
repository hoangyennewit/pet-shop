import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { AdminOrders } from "@/features/admin/AdminOrders";

export const metadata = { title: "Quản lý đơn hàng | Quản trị PawJoy" };

export default function Page(props: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      {props.searchParams.then((sp) => (
        <AdminOrders initialId={typeof sp.id === "string" ? sp.id : null} />
      ))}
    </Suspense>
  );
}

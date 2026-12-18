import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { OrderDetail } from "@/features/order/components/OrderDetail";

export const metadata = { title: "Chi tiết đơn hàng | PawJoy" };

export default function OrderDetailPage(props: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      {props.params.then(({ id }) => (
        <OrderDetail id={id} />
      ))}
    </Suspense>
  );
}

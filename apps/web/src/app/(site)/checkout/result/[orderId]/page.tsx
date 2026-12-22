import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { ZaloPayResult } from "@/features/cart/ZaloPayResult";
import { RequireAuth } from "@/features/auth/RequireAuth";

export const metadata = { title: "Kết quả thanh toán | PawJoy" };

export default function ZaloPayResultPage(props: PageProps<"/checkout/result/[orderId]">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      {props.params.then(({ orderId }) => (
        <RequireAuth>
          <ZaloPayResult orderId={orderId} />
        </RequireAuth>
      ))}
    </Suspense>
  );
}

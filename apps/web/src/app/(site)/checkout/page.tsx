import { RequireAuth } from "@/features/auth/RequireAuth";
import { CheckoutView } from "@/features/cart/CheckoutView";

export const metadata = { title: "Thanh toán | PawJoy" };

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <CheckoutView />
    </RequireAuth>
  );
}

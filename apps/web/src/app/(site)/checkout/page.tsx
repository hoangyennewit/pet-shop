import { RequireAuth } from "@/features/auth/RequireAuth";
import { CheckoutPage as LegacyCheckoutPage } from "@/features/checkout/components/checkout-page";

export const metadata = { title: "Thanh toán | PawJoy" };

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <LegacyCheckoutPage />
    </RequireAuth>
  );
}

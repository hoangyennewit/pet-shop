import { OrderList } from "@/features/order/components/OrderList";

export const metadata = { title: "Đơn hàng của tôi | PawJoy" };

export default function OrdersPage() {
  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Đơn hàng của tôi</h1>
      <OrderList />
    </section>
  );
}

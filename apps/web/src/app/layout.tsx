import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { CustomerLayout } from "@/layouts/customer/CustomerLayout";
import "./globals.css";

export const metadata: Metadata = {
  title: "PawJoy — Mọi điều tốt nhất cho Boss yêu của bạn",
  description:
    "Cửa hàng thú cưng PawJoy: thức ăn, đồ chơi, vệ sinh và phụ kiện chính hãng cho chó mèo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-gray-900">
        <AuthProvider>
          <CartProvider>
            <CustomerLayout>{children}</CustomerLayout>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter, Be_Vietnam_Pro } from "next/font/google";

import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { CustomerLayout } from "@/layouts/customer/CustomerLayout";

import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PawJoy — Mọi điều tốt nhất cho Boss yêu của bạn",
  description:
    "Cửa hàng thú cưng PawJoy: thức ăn, đồ chơi, vệ sinh, phụ kiện chính hãng và dịch vụ cho chó mèo.",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${beVietnamPro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-gray-900">
        <Providers>
          <AuthProvider>
            <CartProvider>
              <CustomerLayout>
                {children}
              </CustomerLayout>
            </CartProvider>
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
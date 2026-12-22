import type { Metadata } from "next";
import { AdminProducts } from "@/features/admin/AdminProducts";

export const metadata: Metadata = {
  title: "Quản lý sản phẩm | Quản trị PawJoy",
};

export default function AdminProductsPage() {
  return <AdminProducts />;
}
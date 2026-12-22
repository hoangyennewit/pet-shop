import type { Metadata } from "next";
import { AdminDashboard } from "@/features/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Tổng quan | Quản trị PawJoy",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
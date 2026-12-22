import type { Metadata } from "next";

import { AdminShell } from "@/features/admin/AdminShell";
import { RequireAuth } from "@/features/auth/RequireAuth";

export const metadata: Metadata = {
  title: "Quản trị | PawJoy",
  description: "Hệ thống quản trị cửa hàng thú cưng PawJoy",
};

export default function AdminLayout({
  children,
}: LayoutProps<"/admin">) {
  return (
    <RequireAuth role="admin">
      <AdminShell>
        {children}
      </AdminShell>
    </RequireAuth>
  );
}
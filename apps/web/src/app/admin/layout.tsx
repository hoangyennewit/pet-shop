import { AdminShell } from "@/features/admin/AdminShell";
import { RequireAuth } from "@/features/auth/RequireAuth";

export const metadata = { title: "Quản trị | PawJoy" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <RequireAuth role="admin">
      <AdminShell>{children}</AdminShell>
    </RequireAuth>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StaffInbox } from "@/features/support/StaffInbox";

export default function StaffPage() {
  const router = useRouter();
  const { user, hydrated, logout } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const allowed = user?.role === "STAFF" || user?.role === "ADMIN";

  useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace("/login");
    else if (!allowed) router.replace("/");
  }, [hydrated, user, allowed, router]);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Không thể đăng xuất.");
    }
  };

  if (!hydrated || !user || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-gray-500">
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col gap-3 bg-[#F8FAFC] p-3 text-gray-900 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-extrabold text-orange-500">PawJoy • Tư vấn khách hàng</h1>
        <div className="flex items-center gap-3 text-sm">
          {user.role === "ADMIN" && (
            <Link href="/admin/products" className="font-semibold text-gray-600 hover:text-orange-600">
              Trang quản trị
            </Link>
          )}
          <span className="hidden font-semibold text-gray-700 sm:inline">{user.fullName}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-red-600"
          >
            Đăng xuất
          </button>
        </div>
      </header>
      {logoutError && <p role="alert" className="text-sm text-red-600">{logoutError}</p>}
      <main className="min-h-0 flex-1">
        <StaffInbox />
      </main>
    </div>
  );
}

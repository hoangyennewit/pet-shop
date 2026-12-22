"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";

import { useAuth } from "./AuthProvider";

interface RequireAuthProps {
  role?: "admin";
  children: ReactNode;
}

/**
 * Bảo vệ trang phía client.
 * API Backend vẫn phải kiểm tra quyền ở mọi request.
 */
export function RequireAuth({
  role,
  children,
}: RequireAuthProps) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anon") {
      const here =
        window.location.pathname +
        window.location.search +
        window.location.hash;

      router.replace(
        `/login?next=${encodeURIComponent(here)}`,
      );
    }
  }, [status, router]);

  if (status !== "authed" || !user) {
    return (
      <PageSpinner label="Đang kiểm tra đăng nhập..." />
    );
  }

  if (role && user.role !== role) {
    return (
      <EmptyState
        icon="🔒"
        title="Bạn không có quyền truy cập trang này"
        action={
          <ButtonLink href="/shop">
            Về cửa hàng
          </ButtonLink>
        }
      />
    );
  }

  return <>{children}</>;
}
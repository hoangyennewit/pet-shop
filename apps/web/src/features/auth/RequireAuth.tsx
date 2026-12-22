"use client";

import type { Role } from "@pet-shop/shared";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "./AuthProvider";

/** Bảo vệ phía client: access token nằm trong bộ nhớ nên server không thể kiểm tra; API vẫn kiểm tra quyền ở mọi request. */
export function RequireAuth({ role, children }: { role?: Role | Role[]; children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anon") {
      const here = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [status, router]);

  if (status !== "authed" || !user) return <PageSpinner label="Đang kiểm tra đăng nhập..." />;
  if (role && ![role].flat().includes(user.role)) {
    return (
      <EmptyState
        icon="🔒"
        title="Bạn không có quyền truy cập trang này"
        action={<ButtonLink href="/shop">Về cửa hàng</ButtonLink>}
      />
    );
  }
  return <>{children}</>;
}

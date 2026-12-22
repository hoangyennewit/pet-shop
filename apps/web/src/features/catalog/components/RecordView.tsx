"use client";

import { useEffect } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { recommendationApi } from "@/lib/api/endpoints";

/** Ghi nhận lượt xem của khách đã đăng nhập để gợi ý sản phẩm. */
export function RecordView({ slug }: { slug: string }) {
  const userId = useAuth().user?.id;
  useEffect(() => {
    if (userId) recommendationApi.view(slug).catch(() => {});
  }, [slug, userId]);
  return null;
}

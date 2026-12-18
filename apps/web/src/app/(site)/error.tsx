"use client";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      icon="😿"
      title="Không tải được dữ liệu"
      description="Máy chủ đang bận hoặc kết nối bị gián đoạn. Vui lòng thử lại."
      action={<Button onClick={reset}>Thử lại</Button>}
    />
  );
}

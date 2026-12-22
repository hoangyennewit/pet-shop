"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/features/auth/AuthProvider";
import { notificationApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { useAsync } from "@/lib/use-async";
import { NotificationList, notificationHref } from "./NotificationList";

export function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useAsync((signal) => notificationApi.list({ page, pageSize: 15 }, { signal }), String(page));

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Thông báo</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await notificationApi.readAll().catch(() => undefined);
            reload();
          }}
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </div>
      {error !== undefined && !data && <Alert>{errorMessage(error)}</Alert>}
      {!data && error === undefined && <PageSpinner />}
      {data && data.items.length === 0 && <EmptyState icon="🔔" title="Chưa có thông báo nào" />}
      {data && data.items.length > 0 && (
        <>
          <NotificationList
            items={data.items}
            onOpen={async (n) => {
              if (!n.read) await notificationApi.read(n.id).catch(() => undefined);
              const href = notificationHref(n, user?.role);
              if (href) router.push(href);
              else reload();
            }}
          />
          <div className="mt-4">
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </div>
        </>
      )}
    </section>
  );
}

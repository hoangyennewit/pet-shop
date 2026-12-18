import { Suspense } from "react";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { AccountSidebar } from "@/features/user/AccountSidebar";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <RequireAuth>
      <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-8 sm:px-6 md:grid-cols-[260px_minmax(0,1fr)]">
        <Suspense fallback={<div />}>
          <AccountSidebar />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireAuth>
  );
}

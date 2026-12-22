import { RequireAuth } from "@/features/auth/RequireAuth";
import { StaffInbox } from "@/features/support/StaffInbox";

export const metadata = { title: "Tư vấn khách hàng | PawJoy" };

export default function StaffPage() {
  return (
    <RequireAuth role={["staff", "admin"]}>
      <StaffInbox />
    </RequireAuth>
  );
}

import { RequireAuth } from "@/features/auth/RequireAuth";
import { StaffDesk } from "@/features/support/StaffDesk";

export const metadata = { title: "Bàn làm việc nhân viên | PawJoy" };

export default function StaffPage() {
  return (
    <RequireAuth role={["staff", "admin"]}>
      <StaffDesk />
    </RequireAuth>
  );
}

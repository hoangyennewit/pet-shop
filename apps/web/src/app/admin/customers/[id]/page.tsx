import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { AdminCustomerDetail } from "@/features/admin/AdminCustomerDetail";

export const metadata = { title: "Chi tiết khách hàng | Quản trị PawJoy" };

export default function Page(props: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      {props.params.then(({ id }) => (
        <AdminCustomerDetail id={id} />
      ))}
    </Suspense>
  );
}

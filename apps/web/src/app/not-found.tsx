import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-24">
      <EmptyState icon="🐾" title="Không tìm thấy trang" description="Trang bạn tìm không tồn tại hoặc đã bị xóa." action={<ButtonLink href="/shop">Về cửa hàng</ButtonLink>} />
    </div>
  );
}

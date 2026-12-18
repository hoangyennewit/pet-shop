import { redirect } from "next/navigation";

// Trang chủ chưa nằm trong phạm vi đợt này, tạm chuyển về cửa hàng.
export default function Home() {
  redirect("/shop");
}

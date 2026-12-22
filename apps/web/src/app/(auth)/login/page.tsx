import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập | PawJoy",
};

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<div>Đang tải...</div>}>
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;

  return (
    <LoginForm
      next={typeof next === "string" ? next : undefined}
    />
  );
}
import { Logo } from "@/components/ui/Logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-6 py-10 md:grid-cols-2">
      <div className="flex justify-center md:justify-start">
        <Logo size="lg" />
      </div>
      <div className="mx-auto w-full max-w-md">{children}</div>
    </main>
  );
}

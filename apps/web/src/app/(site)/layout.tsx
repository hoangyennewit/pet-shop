import { SiteHeader } from "@/components/ui/SiteHeader";
import { HelpWidget } from "@/features/support/HelpWidget";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-brand-tint bg-brand-cream py-6 text-center text-xs text-neutral-500">
        © PawJoy — Cửa hàng thú cưng
      </footer>
      <HelpWidget />
    </>
  );
}

import Link from 'next/link';
import { PawPrint } from 'lucide-react';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="PawJoy, về trang chủ">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
        <PawPrint className="h-6 w-6" aria-hidden />
      </span>
      <span className="text-2xl font-extrabold tracking-tight text-neutral-900">
        Paw<span className="text-orange-500">Joy</span>
      </span>
    </Link>
  );
}
import Link from "next/link";

export function CategoryTile({ href, emoji, label }: { href: string; emoji: string; label: string }) {
  return (
    <Link href={href} className="group flex flex-col items-center gap-3">
      <span className="flex size-36 items-center justify-center rounded-full bg-gradient-to-br from-brand-tint to-yellow-50 text-[4.5rem] transition-transform group-hover:scale-105 sm:size-44 sm:text-[5rem]" aria-hidden="true">
        {emoji}
      </span>
      <span className="w-full min-w-44 max-w-56 rounded-full bg-brand py-2 text-center text-sm font-bold text-white">{label}</span>
    </Link>
  );
}

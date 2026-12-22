import Link from "next/link";

export function Logo({ href = "/shop", size = "md", suffix }: { href?: string; size?: "md" | "lg"; suffix?: string }) {
  const big = size === "lg";
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="PawJoy - trang chủ">
      <span className={`flex items-center justify-center rounded-2xl bg-brand text-white ${big ? "size-20 text-4xl" : "size-11 text-xl"}`} aria-hidden="true">
        🐾
      </span>
      <span className={`font-extrabold tracking-tight ${big ? "text-6xl" : "text-2xl"}`}>
        Paw<span className="text-brand">Joy</span>
        {suffix && <span className="block text-sm font-medium tracking-normal text-neutral-600">{suffix}</span>}
      </span>
    </Link>
  );
}

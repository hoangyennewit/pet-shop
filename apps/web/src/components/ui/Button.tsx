import Link from "next/link";
import type { ComponentProps } from "react";
import { Spinner } from "./Spinner";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
const variants = {
  primary: "bg-brand text-white hover:bg-[#e06000]",
  soft: "bg-brand-soft text-white hover:bg-brand",
  outline: "border border-brand text-brand hover:bg-brand-tint",
  ghost: "text-neutral-700 hover:bg-neutral-100",
  danger: "border border-red-400 text-red-600 hover:bg-red-50",
} as const;
const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-5 py-2.5 text-sm", lg: "px-6 py-3 text-base" } as const;

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export function buttonClass({ variant = "primary", size = "md" }: Style, extra?: string) {
  return [base, variants[variant], sizes[size], extra].filter(Boolean).join(" ");
}

export function Button({
  variant,
  size,
  className,
  loading,
  disabled,
  children,
  type = "button",
  ...props
}: ComponentProps<"button"> & Style & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size }, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Style) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />;
}

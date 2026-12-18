import React from "react";

export function PawLogo({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-sm"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <circle cx="7.5" cy="9" r="2.1" />
        <circle cx="12" cy="6.8" r="2.1" />
        <circle cx="16.5" cy="9" r="2.1" />
        <circle cx="18.2" cy="13.5" r="1.8" />
        <path d="M12 11.2c-3.1 0-5.4 2.2-5.4 4.8 0 1.7 1.3 2.8 3 2.8 1.1 0 1.7-.4 2.4-.4s1.3.4 2.4.4c1.7 0 3-1.1 3-2.8 0-2.6-2.3-4.8-5.4-4.8z" />
      </svg>
    </div>
  );
}

export function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

export function CartIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="M6 6h15l-1.5 9h-12z" strokeLinejoin="round" />
      <path d="M6 6 5 3H2" strokeLinecap="round" />
      <circle cx="9.5" cy="20" r="1.2" fill="currentColor" />
      <circle cx="17.5" cy="20" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function ShoppingBagIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="M6 8h12l1 12H5L6 8Z" strokeLinejoin="round" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
    </svg>
  );
}

export function UserAvatarCircle({ size = 76 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-400 via-orange-500 to-red-500 shadow-md"
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <circle cx="32" cy="24" r="11" fill="#FFE6CC" />
        <path
          d="M12 58c2-11 10-17 20-17s18 6 20 17"
          fill="#FFE6CC"
        />
        <circle cx="18" cy="18" r="2" fill="#FFFFFF" opacity="0.65" />
        <circle cx="48" cy="22" r="1.5" fill="#FFFFFF" opacity="0.7" />
      </svg>
    </div>
  );
}

export function EditIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <path d="M12 20h9" strokeLinecap="round" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" strokeLinejoin="round" />
    </svg>
  );
}

export function TrashIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <path d="M3 6h18" strokeLinecap="round" />
      <path d="M8 6V4h8v2" strokeLinejoin="round" />
      <path d="M19 6l-1 14H6L5 6" strokeLinejoin="round" />
      <path d="M10 11v5M14 11v5" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
      <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronLeftIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className}>
      <path d="m15 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TicketIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9Z" />
      <path d="M13 7v10" strokeDasharray="2 2" />
    </svg>
  );
}

export function CategoryIconSvg({
  type,
  className = "h-16 w-16",
}: {
  type: "food" | "pate" | "treats" | "toys";
  className?: string;
}) {
  if (type === "food") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M19 16h24l4 36a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3l2-36Z"
          fill="#FFF8F3"
          stroke="#F97316"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M19 16l4-6h18l2 6" fill="#FFF8F3" stroke="#F97316" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M19 22h24" stroke="#F97316" strokeWidth="2.4" />
        <circle cx="31" cy="36" r="5" fill="#FDE047" stroke="#F97316" strokeWidth="2.2" />
        <circle cx="25" cy="31" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="37" cy="31" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="37" cy="43" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="44" cy="18" r="6.5" fill="#FDE047" stroke="#F97316" strokeWidth="2.4" />
        <path d="M44 15v6M41 18h6" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === "pate") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect
          x="18"
          y="22"
          width="28"
          height="31"
          rx="4"
          fill="#FFF8F3"
          stroke="#F97316"
          strokeWidth="2.8"
        />
        <rect x="18" y="31" width="28" height="12" fill="#FDE047" stroke="#F97316" strokeWidth="2.4" />
        <path d="M25 37h14" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 22h32" stroke="#F97316" strokeWidth="2.8" strokeLinecap="round" />
        <path
          d="M22 22c0-4 4-6 10-6s10 2 10 6"
          fill="#FFF8F3"
          stroke="#F97316"
          strokeWidth="2.6"
        />
        <circle cx="32" cy="13" r="3" fill="#FDE047" stroke="#F97316" strokeWidth="2.2" />
      </svg>
    );
  }

  if (type === "treats") {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect
          x="18"
          y="19"
          width="24"
          height="34"
          rx="5"
          fill="#FFF8F3"
          stroke="#F97316"
          strokeWidth="2.8"
        />
        <rect
          x="21"
          y="12"
          width="18"
          height="7"
          rx="2.5"
          fill="#F97316"
          stroke="#F97316"
          strokeWidth="2.2"
        />
        <circle cx="26" cy="31" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="31" cy="29" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="28" cy="36" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        <circle cx="26" cy="43" r="2.2" fill="#FDE047" stroke="#F97316" strokeWidth="1.8" />
        {/* Bone badge */}
        <path
          d="M36 37.5a3 3 0 1 1 2.5-4.6l6 3.5a3 3 0 1 1-2.5 5.2l-6-4.1Z"
          fill="#FFF8F3"
          stroke="#F97316"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="36" cy="34" r="2.5" fill="#FFF8F3" stroke="#F97316" strokeWidth="2.2" />
        <circle cx="34.5" cy="38.5" r="2.5" fill="#FFF8F3" stroke="#F97316" strokeWidth="2.2" />
        <circle cx="46.5" cy="39.5" r="2.5" fill="#FFF8F3" stroke="#F97316" strokeWidth="2.2" />
        <circle cx="45" cy="44" r="2.5" fill="#FFF8F3" stroke="#F97316" strokeWidth="2.2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle
        cx="29"
        cy="36"
        r="14"
        fill="#FFF8F3"
        stroke="#F97316"
        strokeWidth="2.8"
      />
      <path
        d="M23 24c4 7 4 17 0 24M35 24c-4 7-4 17 0 24"
        stroke="#F97316"
        strokeWidth="2.5"
      />
      <rect x="26.5" y="22.5" width="5" height="27" rx="2.5" fill="#FDE047" opacity="0.85" />
      <path
        d="M40 25l10-10"
        stroke="#F97316"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M20 18l-2-4M26 16l-1-4M46 28l4 1"
        stroke="#F97316"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

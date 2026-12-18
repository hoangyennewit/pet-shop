"use client";

import { useRef } from "react";

export const OTP_LENGTH = 6;

/** 6 ô nhập, tự chuyển ô, hỗ trợ dán và phím mũi tên/backspace. */
export function OtpInput({ value, onChange, disabled, invalid }: { value: string; onChange: (v: string) => void; disabled?: boolean; invalid?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? "");

  function setAt(i: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      onChange((value.slice(0, i) + value.slice(i + 1)).slice(0, OTP_LENGTH));
      return;
    }
    const next = (value.slice(0, i) + clean).slice(0, OTP_LENGTH) + (clean.length === 1 ? value.slice(i + 1) : "");
    onChange(next.slice(0, OTP_LENGTH));
    refs.current[Math.min(i + clean.length, OTP_LENGTH - 1)]?.focus();
  }

  return (
    <div role="group" aria-label="Mã OTP gồm 6 chữ số" className="flex justify-between gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Chữ số thứ ${i + 1}`}
          aria-invalid={invalid || undefined}
          maxLength={OTP_LENGTH}
          onChange={(e) => setAt(i, e.target.value)}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) {
              e.preventDefault();
              onChange(value.slice(0, i - 1));
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
          }}
          className={`size-12 rounded-xl border text-center text-xl font-bold outline-none focus:border-brand disabled:bg-neutral-100 ${invalid ? "border-red-400" : "border-neutral-300"}`}
        />
      ))}
    </div>
  );
}

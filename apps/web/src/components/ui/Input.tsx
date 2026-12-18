import { useId, type ComponentProps, type ReactNode } from "react";

type Props = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  pill?: boolean;
  hideLabel?: boolean;
};

export function Input({ label, error, hint, pill, hideLabel, className = "", required, ...props }: Props) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block text-sm font-semibold text-neutral-800"}>
        {label}
        {required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
      </label>
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full border bg-white px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-brand disabled:bg-neutral-100 ${
          pill ? "rounded-full shadow-sm" : "rounded-xl"
        } ${error ? "border-red-400" : "border-neutral-300"} ${className}`}
        {...props}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-neutral-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

type SelectProps = Omit<ComponentProps<"select">, "id"> & { label: string; hideLabel?: boolean };

export function Select({ label, hideLabel, className = "", children, ...props }: SelectProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block text-sm font-semibold text-neutral-800"}>
        {label}
      </label>
      <select
        id={id}
        className={`rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

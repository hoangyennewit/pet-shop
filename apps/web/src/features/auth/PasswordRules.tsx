const RULES = [
  { label: "Tối thiểu 8 ký tự", test: (p: string) => p.length >= 8 },
  { label: "Có chữ thường (a-z)", test: (p: string) => /[a-z]/.test(p) },
  { label: "Có chữ hoa (A-Z)", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Có chữ số (0-9)", test: (p: string) => /\d/.test(p) },
];

export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs" aria-label="Yêu cầu mật khẩu">
      {RULES.map((r) => {
        const ok = r.test(password);
        return (
          <li key={r.label} className={ok ? "text-emerald-600" : "text-neutral-500"}>
            <span aria-hidden="true">{ok ? "✓" : "○"}</span> {r.label}
            <span className="sr-only">{ok ? " (đạt)" : " (chưa đạt)"}</span>
          </li>
        );
      })}
    </ul>
  );
}

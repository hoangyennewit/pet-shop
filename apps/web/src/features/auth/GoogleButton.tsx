"use client";

import Script from "next/script";
import { useRef } from "react";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};

/** Nút "Đăng nhập bằng Google"; chỉ hiện khi đã cấu hình Client ID. */
export function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!CLIENT_ID) return null;

  function render() {
    const google = (window as unknown as { google?: { accounts: { id: GoogleId } } }).google;
    if (!google || !ref.current) return;
    google.accounts.id.initialize({ client_id: CLIENT_ID!, callback: (r) => onToken(r.credential) });
    google.accounts.id.renderButton(ref.current, { theme: "outline", size: "large", shape: "pill", width: 280 });
  }

  return (
    <div className="flex justify-center">
      <Script src="https://accounts.google.com/gsi/client" onReady={render} />
      <div ref={ref} className="min-h-10" />
    </div>
  );
}

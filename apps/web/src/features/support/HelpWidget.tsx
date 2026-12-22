"use client";

import type { ChatInput } from "@pet-shop/shared";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { chatApi, supportApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { Thread } from "./Thread";

type Turn = ChatInput["history"][number];

function AiChat({ turns, setTurns }: { turns: Turn[]; setTurns: (t: Turn[]) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    const next: Turn[] = [...turns, { role: "user", text: message }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      const { reply } = await chatApi.send({ message, history: turns.slice(-10).map((t) => ({ ...t, text: t.text.slice(0, 2000) })) });
      setTurns([...next, { role: "model", text: reply }]);
    } catch (err) {
      setTurns([...next, { role: "model", text: errorMessage(err) }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        <p className="rounded-2xl bg-neutral-100 px-3 py-2 text-sm">Xin chào! Bạn cần hỏi gì về bé cưng?</p>
        {turns.map((t, i) => (
          <p key={i} className={`w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap ${t.role === "user" ? "ml-auto bg-brand text-white" : "bg-neutral-100"}`}>{t.text}</p>
        ))}
        {busy && <p className="text-xs text-neutral-500">Đang trả lời...</p>}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-neutral-200 p-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Câu hỏi cho trợ lý" placeholder="Nhập câu hỏi..." className="min-w-0 flex-1 rounded-full border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand" />
        <button type="submit" disabled={busy} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60">Gửi</button>
      </form>
    </div>
  );
}

/** Nút hỗ trợ nổi: trợ lý AI và nhắn tin với nhân viên. */
export function HelpWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ai" | "staff">("ai");
  const [turns, setTurns] = useState<Turn[]>([]);
  const tabClass = (on: boolean) => `flex-1 py-2 text-sm font-semibold ${on ? "border-b-2 border-brand text-brand" : "text-neutral-500"}`;

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <div role="dialog" aria-label="Hỗ trợ" className="flex h-[min(480px,70dvh)] w-[min(360px,calc(100vw-2rem))] flex-col rounded-2xl border border-neutral-200 bg-white shadow-xl">
          <div className="flex border-b border-neutral-200">
            <button type="button" className={tabClass(tab === "ai")} onClick={() => setTab("ai")}>Trợ lý AI</button>
            <button type="button" className={tabClass(tab === "staff")} onClick={() => setTab("staff")}>Nhân viên</button>
          </div>
          {tab === "ai" ? (
            <AiChat turns={turns} setTurns={setTurns} />
          ) : !user ? (
            <p className="m-auto p-4 text-center text-sm">
              <Link href="/login" className="font-semibold text-brand hover:underline">Đăng nhập</Link> để nhắn tin với nhân viên.
            </p>
          ) : user.role !== "customer" ? (
            <p className="m-auto p-4 text-center text-sm">
              <Link href="/staff" className="font-semibold text-brand hover:underline">Mở hộp thư tư vấn</Link>
            </p>
          ) : (
            <Thread key={user.id} staff={false} load={supportApi.thread} send={supportApi.send} markRead={supportApi.markRead} />
          )}
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="rounded-full bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg">
        {open ? "Đóng" : "💬 Hỗ trợ"}
      </button>
    </div>
  );
}

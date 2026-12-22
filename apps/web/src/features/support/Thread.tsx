"use client";

/* eslint-disable @next/next/no-img-element -- ảnh là data URL */
import type { SupportMessageDto, SupportMessageInput, SupportThreadDto } from "@pet-shop/shared";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { errorMessage } from "@/lib/errors";
import { compressImage, formatMessageTime } from "./image";

type Props = {
  /** true: đang xem với tư cách nhân viên. */
  staff: boolean;
  load: (after: number) => Promise<SupportThreadDto>;
  send: (message: SupportMessageInput) => Promise<SupportMessageDto>;
  markRead: (messageId: number) => Promise<void>;
};

const merge = (a: SupportMessageDto[], b: SupportMessageDto[]) =>
  b.length ? [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.id - y.id) : a;

/** Khung hội thoại, hỏi tin mới mỗi 4 giây. Đổi hội thoại thì truyền `key` khác để tạo lại. */
export function Thread({ staff, load, send, markRead }: Props) {
  const [messages, setMessages] = useState<SupportMessageDto[]>([]);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const api = useRef({ load, markRead });
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.current = { load, markRead };
  });

  useEffect(() => {
    let stopped = false;
    let after = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const thread = await api.current.load(after);
        if (stopped) return;
        // Mốc chỉ tăng theo kết quả hỏi tin để không sót tin đến xen giữa.
        after = thread.messages.at(-1)?.id ?? after;
        setMessages((m) => merge(m, thread.messages));
        setError(null);
      } catch (e) {
        if (stopped) return;
        setError(errorMessage(e));
      }
      timer = setTimeout(poll, 4000);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const lastIncoming = messages.findLast((m) => m.fromStaff !== staff)?.id;
  useEffect(() => {
    if (lastIncoming) api.current.markRead(lastIncoming).catch(() => {});
  }, [lastIncoming]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setImage(await compressImage(file));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đọc được ảnh");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || (!text.trim() && !image)) return;
    setBusy(true);
    try {
      const sent = await send({ body: text.trim(), image });
      setMessages((m) => merge(m, [sent]));
      setText("");
      setImage(undefined);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {messages.length === 0 && <p className="text-center text-xs text-neutral-500">Chưa có tin nhắn.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.fromStaff === staff ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.fromStaff === staff ? "bg-brand text-white" : "bg-neutral-100"}`}>
              {m.image && <img src={m.image} alt="Ảnh đính kèm" className="mb-1 max-h-48 rounded-lg" />}
              {m.body && <p className="break-words whitespace-pre-wrap">{m.body}</p>}
              <p className="text-right text-[10px] opacity-70">{formatMessageTime(m.createdAt)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="space-y-2 border-t border-neutral-200 p-2">
        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        {image && (
          <button type="button" onClick={() => setImage(undefined)} className="flex items-center gap-2 text-xs">
            <img src={image} alt="Ảnh sẽ gửi" className="size-12 rounded object-cover" /> Bỏ ảnh
          </button>
        )}
        <div className="flex items-center gap-2">
          <label className="cursor-pointer rounded-full border border-neutral-300 px-3 py-2 text-xs">
            Ảnh
            <input type="file" accept="image/*" onChange={pick} className="sr-only" />
          </label>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn..." className="min-w-0 flex-1 rounded-full border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand" />
          <button type="submit" disabled={busy} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60">Gửi</button>
        </div>
      </form>
    </div>
  );
}

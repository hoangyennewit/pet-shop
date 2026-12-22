'use client';

/* eslint-disable @next/next/no-img-element -- ảnh là data URL, next/image không tối ưu được */
import { useCallback, useEffect, useRef, useState } from 'react';
import { staffSupportApi, type SupportConversation } from './api';
import { compressImage, formatMessageTime } from './image';
import { useThread } from './use-thread';

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Có lỗi xảy ra');

function useConversations() {
  const [conversations, setConversations] = useState<SupportConversation[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const list = await staffSupportApi.conversations();
        if (stopped) return;
        setConversations(list);
        setError('');
      } catch (err) {
        if (stopped) return;
        setError(errorText(err));
      }
      timer = setTimeout(poll, 5000);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  return { conversations, error };
}

function Thread({ conversation, onBack }: { conversation: SupportConversation; onBack: () => void }) {
  const { id } = conversation;
  const load = useCallback((after: number) => staffSupportApi.thread(id, after), [id]);
  const { messages, error, append } = useThread(id, load);
  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const lastCustomerId = messages.findLast((message) => !message.fromStaff)?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  useEffect(() => {
    if (lastCustomerId) staffSupportApi.markRead(id, lastCustomerId).catch(() => {});
  }, [id, lastCustomerId]);

  const selectImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setImage(await compressImage(file));
      setSendError('');
    } catch (err) {
      setSendError(errorText(err));
    }
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = input.trim();
    if (sending || (!body && !image)) return;
    setSending(true);
    setSendError('');
    try {
      append(await staffSupportApi.send(id, { body, image: image ?? undefined }));
      setInput('');
      setImage(null);
    } catch (err) {
      setSendError(errorText(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <header className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <button type="button" onClick={onBack} className="text-sm font-semibold text-orange-600 md:hidden">
          ← Danh sách
        </button>
        <div className="min-w-0">
          <p className="truncate font-bold text-gray-900">{conversation.customerName}</p>
          <p className="truncate text-xs text-gray-500">{conversation.customerEmail}</p>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.fromStaff ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm ${
                message.fromStaff ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-900'
              }`}
            >
              {message.fromStaff && (
                <p className="mb-1 text-[11px] font-semibold opacity-80">{message.senderName ?? 'Nhân viên'}</p>
              )}
              {message.image && <img src={message.image} alt="Ảnh đính kèm" className="mb-1 max-h-64 rounded-xl" />}
              {message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}
              <p className="mt-1 text-right text-[10px] opacity-70">{formatMessageTime(message.createdAt)}</p>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <footer className="border-t border-gray-100 p-3">
        {(sendError || error) && (
          <p role="alert" className="mb-2 text-xs font-medium text-red-600">
            {sendError || error}
          </p>
        )}
        {image && (
          <div className="mb-2 flex items-center gap-2">
            <img src={image} alt="Ảnh sẽ gửi" className="h-14 w-14 rounded-lg object-cover" />
            <button type="button" onClick={() => setImage(null)} className="text-xs text-gray-500 hover:text-red-600">
              Bỏ ảnh
            </button>
          </div>
        )}
        <form onSubmit={send} className="flex items-center gap-2">
          <label className="cursor-pointer rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
            Ảnh
            <input type="file" accept="image/*" onChange={selectImage} className="sr-only" />
          </label>
          <input
            type="text"
            value={input}
            maxLength={1000}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Nhập nội dung tư vấn..."
            aria-label="Nội dung tư vấn"
            className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            disabled={sending || (!input.trim() && !image)}
            className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            Gửi
          </button>
        </form>
      </footer>
    </>
  );
}

export function StaffInbox() {
  const { conversations, error } = useConversations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = conversations?.find((item) => item.id === selectedId);

  return (
    <div className="flex h-full min-h-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <aside
        className={`w-full shrink-0 overflow-y-auto border-r border-gray-100 md:block md:w-80 ${selected ? 'hidden' : ''}`}
      >
        {error && <p role="alert" className="p-4 text-sm text-red-600">{error}</p>}
        {!conversations && !error && <p className="p-4 text-sm text-gray-500">Đang tải...</p>}
        {conversations?.length === 0 && <p className="p-4 text-sm text-gray-500">Chưa có khách nào nhắn tin.</p>}
        {conversations?.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedId(item.id)}
            className={`flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left hover:bg-orange-50 ${
              item.id === selectedId ? 'bg-orange-50' : ''
            }`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-gray-900">{item.customerName}</span>
              <span className="block truncate text-xs text-gray-500">{item.lastMessage}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-[10px] text-gray-400">{formatMessageTime(item.lastMessageAt)}</span>
              {item.unread > 0 && item.id !== selectedId && (
                <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{item.unread}</span>
              )}
            </span>
          </button>
        ))}
      </aside>

      <section className={`min-w-0 flex-1 flex-col md:flex ${selected ? 'flex' : 'hidden'}`}>
        {selected ? (
          <Thread key={selected.id} conversation={selected} onBack={() => setSelectedId(null)} />
        ) : (
          <p className="m-auto text-sm text-gray-500">Chọn một khách hàng để bắt đầu tư vấn.</p>
        )}
      </section>
    </div>
  );
}

'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { customerSupportApi } from '@/features/support/api';
import { compressImage, formatMessageTime } from '@/features/support/image';
import { useThread } from '@/features/support/use-thread';

interface PendingImage {
  data: string;
  name: string;
}

const WIDGET_EVENT = 'pawjoy-widget-open';

const QUICK_REPLIES = [
  'Kiểm tra tình trạng đơn giúp mình',
  'Sản phẩm bị lỗi, cần đổi trả',
  'Mình muốn đổi địa chỉ giao hàng',
  'Tư vấn phí ship & giao hàng',
];

function HeadsetIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 13a8 8 0 0 1 16 0" />
      <rect x="2" y="12" width="4" height="6" rx="2" />
      <rect x="18" y="12" width="4" height="6" rx="2" />
      <path d="M20 18a4 4 0 0 1-4 4h-3" />
    </svg>
  );
}

function SendIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 2L11 13" />
      <path d="M22 2L15 22L11 13L2 9L22 2Z" />
    </svg>
  );
}

function CloseIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 6L6 18" />
      <path d="M6 6L18 18" />
    </svg>
  );
}

function ImageIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="M21 15l-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 18" />
    </svg>
  );
}

export default function SupportChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { messages, unread, error, append } = useThread(
    user?.id ?? null,
    customerSupportApi.thread,
    isOpen ? 3000 : 15000,
  );
  const hasUnread = unread > 0;
  const lastStaffId = messages.findLast((message) => message.fromStaff)?.id;

  const [input, setInput] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tự đóng khung CSKH khi người dùng mở PawJoyAI
  useEffect(() => {
    const handleOtherWidgetOpen = (e: Event) => {
      const target = (e as CustomEvent<string>).detail;
      if (target !== 'support') {
        setIsOpen(false);
      }
    };
    window.addEventListener(WIDGET_EVENT, handleOtherWidgetOpen);
    return () => window.removeEventListener(WIDGET_EVENT, handleOtherWidgetOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // Đang mở khung chat thì đánh dấu đã đọc tin mới nhất của nhân viên
  useEffect(() => {
    if (!isOpen || !lastStaffId) return;
    customerSupportApi.markRead(lastStaffId).catch(() => {});
  }, [isOpen, lastStaffId]);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      window.dispatchEvent(new CustomEvent(WIDGET_EVENT, { detail: 'support' }));
    }
  };

  const handleSelectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setPendingImage({ data: await compressImage(file), name: file.name });
      setUploadError('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Không đọc được ảnh.');
    }
  };

  const handleSend = async (quickReply?: string) => {
    if (isSending) return;
    const body = (quickReply ?? input).trim();
    const image = quickReply === undefined ? pendingImage?.data : undefined;
    if (!body && !image) return;

    setIsSending(true);
    setUploadError('');
    try {
      append(await customerSupportApi.send({ body, image }));
      if (quickReply === undefined) {
        setInput('');
        setPendingImage(null);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Không gửi được tin nhắn.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Khung cửa sổ Chat hỗ trợ khách hàng */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Hỗ trợ khách hàng PawJoy"
          className="fixed bottom-4 left-4 right-4 z-[60] flex h-[75vh] max-h-[580px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:bottom-5 sm:left-auto sm:right-[116px] sm:z-50 sm:h-[580px] sm:max-h-[calc(100vh-2.5rem)] sm:w-[400px]"
        >
          <header className="flex items-center justify-between bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0284C7] shadow-sm">
                <HeadsetIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold leading-tight">
                  Hỗ trợ khách hàng
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-white/95">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>CSKH PawJoy • 8:00 – 22:00</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng khung hỗ trợ"
                className="rounded-full p-1.5 text-white/90 transition hover:bg-white/20 hover:text-white"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Vùng tin nhắn */}
          <div className="flex-1 space-y-3.5 overflow-y-auto bg-white p-4">
            {!user ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <p className="text-sm text-gray-600">
                  Đăng nhập để nhắn tin với nhân viên tư vấn PawJoy.
                </p>
                <Link
                  href="/login"
                  className="rounded-full bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
                >
                  Đăng nhập
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-100 bg-sky-50 text-[#0284C7]">
                    <HeadsetIcon className="h-4 w-4" />
                  </div>
                  <div className="max-w-[78%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-4 py-2.5 text-[14px] leading-relaxed text-gray-800 shadow-sm">
                    Chào bạn! Bạn cần PawJoy tư vấn gì? Nhân viên sẽ trả lời ngay khi có thể.
                  </div>
                </div>

                {messages.map((msg) =>
                  msg.fromStaff ? (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-100 bg-sky-50 text-[#0284C7]">
                        <HeadsetIcon className="h-4 w-4" />
                      </div>
                      <div className="max-w-[78%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-4 py-2.5 text-[14px] leading-relaxed text-gray-800 shadow-sm">
                        <p className="mb-1 text-[11px] font-semibold text-[#0284C7]">
                          {msg.senderName ?? 'Nhân viên'} • CSKH
                        </p>
                        {msg.image && (
                          <img
                            src={msg.image}
                            alt="Ảnh nhân viên gửi"
                            className="mb-2 max-h-44 w-full rounded-xl object-cover"
                          />
                        )}
                        {msg.body && <p className="whitespace-pre-wrap break-words">{msg.body}</p>}
                        <p className="mt-1.5 text-[10.5px] text-gray-400">
                          {formatMessageTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[78%] rounded-2xl rounded-tr-md bg-[#0284C7] px-3.5 py-2.5 text-[14px] leading-relaxed text-white shadow-sm">
                        {msg.image && (
                          <img
                            src={msg.image}
                            alt="Ảnh đính kèm"
                            className="mb-2 max-h-44 w-full rounded-xl object-cover"
                          />
                        )}
                        {msg.body && <p className="whitespace-pre-wrap break-words">{msg.body}</p>}
                        <p className="mt-1 text-right text-[10px] text-white/80">
                          {formatMessageTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  ),
                )}

                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-2 pl-10">
                    {QUICK_REPLIES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleSend(item)}
                        className="rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-medium text-[#0284C7] transition hover:border-sky-400 hover:bg-sky-100"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}

                {error && <p className="text-center text-xs text-red-500">{error}</p>}
              </>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Ô nhập tin nhắn + đính kèm ảnh */}
          {user && (
          <footer className="border-t border-gray-100 bg-white px-4 pb-2.5 pt-2.5">
            {pendingImage && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-sky-100 bg-sky-50/60 p-1.5">
                <img
                  src={pendingImage.data}
                  alt={pendingImage.name}
                  className="h-10 w-10 rounded-lg object-cover"
                />
                <span className="flex-1 truncate text-xs text-gray-700">
                  {pendingImage.name}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label="Xóa ảnh đính kèm"
                  className="rounded-full p-1 text-gray-500 hover:bg-white hover:text-red-500"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            {uploadError && (
              <p className="mb-2 text-[11px] font-medium text-red-500">
                {uploadError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50/70 py-1.5 pl-2 pr-1.5 transition focus-within:border-[#0284C7] focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-100"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSelectImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Đính kèm hình ảnh"
                title="Đính kèm ảnh (tối đa 5MB)"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-sky-100 hover:text-[#0284C7]"
              >
                <ImageIcon className="h-4 w-4" />
              </button>
              <input
                ref={inputRef}
                type="text"
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhắn với nhân viên CSKH..."
                className="flex-1 bg-transparent text-[14px] text-gray-800 placeholder:text-gray-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={(!input.trim() && !pendingImage) || isSending}
                aria-label="Gửi tin nhắn cho CSKH"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0284C7] text-white transition hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:bg-sky-100 disabled:text-sky-300"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-2 text-center text-[10.5px] text-gray-400">
              Hỗ trợ khách hàng PawJoy
            </p>
          </footer>
          )}
        </section>
      )}

      {/* Nút tròn nổi phía trên (Chat hỗ trợ khách hàng) */}
      <div className="group fixed bottom-[116px] right-7 z-50 flex items-center">
        {!isOpen && (
          <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-md transition group-hover:opacity-100">
            Hỗ trợ khách hàng
          </span>
        )}

        <button
          type="button"
          onClick={handleToggle}
          aria-label={isOpen ? 'Đóng chat hỗ trợ khách hàng' : 'Mở chat hỗ trợ khách hàng'}
          className="relative flex h-16 w-16 items-center justify-center rounded-full border border-sky-100 bg-white shadow-[0_6px_24px_rgba(2,132,199,0.24)] transition duration-200 hover:scale-105 hover:shadow-[0_8px_28px_rgba(2,132,199,0.34)] active:scale-95"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] text-white shadow-sm">
            {isOpen ? (
              <CloseIcon className="h-6 w-6" />
            ) : (
              <HeadsetIcon className="h-6 w-6" />
            )}
          </span>

          {!isOpen && hasUnread ? (
            <span className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-red-500" />
          ) : (
            !isOpen && (
              <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
            )
          )}
        </button>
      </div>
    </>
  );
}
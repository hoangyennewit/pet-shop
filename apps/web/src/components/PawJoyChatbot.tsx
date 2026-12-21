'use client';

import React, { useEffect, useRef, useState } from 'react';
import { sendChatMessage, type ChatHistoryItem } from '@/features/chatbot/api';

type Sender = 'bot' | 'user' | 'system';

interface ChatMessage {
  id: string;
  sender: Sender;
  text: string;
  time?: string;
  imageUrl?: string;
  imageName?: string;
}

interface PendingImage {
  url: string;
  name: string;
}

const WIDGET_EVENT = 'pawjoy-widget-open';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'ai-sys-init',
    sender: 'system',
    text: 'Đã kết nối với PawJoyAI',
  },
  {
    id: 'ai-welcome',
    sender: 'bot',
    text: 'Xin chào! Mình là trợ lý AI của PawJoy. Mình có thể giúp gì cho bạn?',
  },
];

const QUICK_SUGGESTIONS = [
  'Tư vấn súp thưởng cho mèo',
  'Mã giảm giá & Freeship',
  'Gợi ý theo độ tuổi thú cưng',
];

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PawOutlineIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="15 17 70 70"
      fill="none"
      stroke="currentColor"
      strokeWidth={6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M 23 60 C 21 50, 34 46, 43 54 C 49 59, 54 64, 50 72 C 46 79, 34 79, 27 74 C 23 71, 24 65, 23 60 Z" />
      <circle cx="45" cy="31" r="6" />
      <circle cx="63" cy="42" r="6" />
      <circle cx="72" cy="61" r="6" />
    </svg>
  );
}

function SparkleIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3l1.6 4.8a2 2 0 0 0 1.3 1.3L20 11l-5.1 1.9a2 2 0 0 0-1.3 1.3L12 19l-1.6-4.8a2 2 0 0 0-1.3-1.3L4 11l5.1-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
      <path d="M19 4v3M17.5 5.5h3" />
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

export default function PawJoyChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messageSequenceRef = useRef(0);
  const requestControllerRef = useRef<AbortController | null>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // Tự đóng khung AI khi người dùng mở khung Hỗ trợ CSKH
  useEffect(() => {
    const handleOtherWidgetOpen = (e: Event) => {
      const target = (e as CustomEvent<string>).detail;
      if (target !== 'ai') {
        setIsOpen(false);
      }
    };
    window.addEventListener(WIDGET_EVENT, handleOtherWidgetOpen);
    return () => window.removeEventListener(WIDGET_EVENT, handleOtherWidgetOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    inputRef.current?.focus();
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      setHasUnread(false);
      window.dispatchEvent(new CustomEvent(WIDGET_EVENT, { detail: 'ai' }));
    }
  };

  const nextMessageId = (sender: 'u' | 'b') =>
    `ai-${sender}-${++messageSequenceRef.current}`;

  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Chỉ hỗ trợ gửi tệp hình ảnh (PNG, JPG, WebP...).');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setUploadError('Dung lượng ảnh tối đa là 5MB.');
      return;
    }

    setUploadError('');
    if (pendingImage) {
      URL.revokeObjectURL(pendingImage.url);
      createdUrlsRef.current.delete(pendingImage.url);
    }

    const url = URL.createObjectURL(file);
    createdUrlsRef.current.add(url);
    setPendingImage({ url, name: file.name });
  };

  const handleRemovePendingImage = () => {
    if (!pendingImage) return;
    URL.revokeObjectURL(pendingImage.url);
    createdUrlsRef.current.delete(pendingImage.url);
    setPendingImage(null);
  };

  const handleSend = async (rawText?: string) => {
    if (isTyping || requestControllerRef.current) return;
    const trimmed = (rawText ?? input).trim();
    const attached = rawText === undefined ? pendingImage : null;

    if (!trimmed && !attached) return;

    const history: ChatHistoryItem[] = messages
      .filter(
        (message): message is ChatMessage & { sender: 'bot' | 'user' } =>
          message.sender === 'bot' || message.sender === 'user',
      )
      .filter((message) => message.text.trim().length > 0)
      .map((message): ChatHistoryItem => ({
        role: message.sender === 'user' ? 'user' : 'model',
        text: message.text.slice(-2000),
      }))
      .slice(-20);

    const userMsg: ChatMessage = {
      id: nextMessageId('u'),
      sender: 'user',
      text: trimmed,
      time: formatCurrentTime(),
      imageUrl: attached?.url,
      imageName: attached?.name,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) {
      setInput('');
      setPendingImage(null);
    }
    setUploadError('');
    setIsTyping(true);

    const controller = new AbortController();
    requestControllerRef.current = controller;

    try {
      const response = trimmed
        ? await sendChatMessage(trimmed, history, controller.signal)
        : null;
      const imageNotice = attached && trimmed
        ? '\n\nLưu ý: backend hiện chưa hỗ trợ phân tích ảnh đính kèm.'
        : '';
      const botMsg: ChatMessage = {
        id: nextMessageId('b'),
        sender: 'bot',
        text:
          (response?.reply ??
            'Hiện mình chưa thể phân tích ảnh đính kèm. Bạn mô tả bằng tin nhắn văn bản nhé.') +
          imageNotice,
        time: formatCurrentTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      if (!controller.signal.aborted) {
        const detail =
          error instanceof Error
            ? error.message
            : 'Vui lòng thử lại sau ít phút.';
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('b'),
            sender: 'bot',
            text: `Xin lỗi, hiện không thể kết nối với chatbot. ${detail}`,
            time: formatCurrentTime(),
          },
        ]);
      }
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
        setIsTyping(false);
        if (!isOpenRef.current && !controller.signal.aborted) {
          setHasUnread(true);
        }
      }
    }
  };

  const handleResetChat = () => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    createdUrlsRef.current.clear();

    setMessages(INITIAL_MESSAGES);
    setInput('');
    setUploadError('');
    setPendingImage(null);
    setIsTyping(false);
    setHasUnread(false);
  };

  return (
    <>
      {/* Khung cửa sổ PawJoyAI — mở sang bên trái giống CSKH */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Trợ lý PawJoyAI"
          className="fixed bottom-4 left-4 right-4 z-[60] flex h-[75vh] max-h-[580px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:bottom-5 sm:left-auto sm:right-[116px] sm:z-50 sm:h-[580px] sm:max-h-[calc(100vh-2.5rem)] sm:w-[400px]"
        >
          <header className="flex items-center justify-between bg-gradient-to-r from-[#F97316] to-[#EA580C] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#F97316] shadow-sm">
                <PawOutlineIcon className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[15px] font-bold leading-tight">PawJoyAI</h2>
                  <SparkleIcon className="h-4 w-4 text-white/90" />
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-white/95">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Đang trực tuyến</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 2 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-white/90 transition hover:bg-white/20 hover:text-white"
                >
                  Làm mới
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng PawJoyAI"
                className="rounded-full p-1.5 text-white/90 transition hover:bg-white/20 hover:text-white"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Vùng tin nhắn */}
          <div className="flex-1 space-y-3.5 overflow-y-auto bg-white p-4">
            {messages.map((msg) => {
              if (msg.sender === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-medium text-gray-500">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              if (msg.sender === 'bot') {
                return (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-orange-50 text-[#F97316]">
                      <PawOutlineIcon className="h-5 w-5" />
                    </div>
                    <div className="max-w-[78%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-4 py-2.5 text-[14px] leading-relaxed text-gray-800 shadow-sm">
                      <p className="mb-1 text-[11px] font-semibold text-[#EA580C]">
                        PawJoyAI • Trợ lý AI
                      </p>
                      <p>{msg.text}</p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-gray-400">
                        <SparkleIcon className="h-3 w-3" />
                        <span>Trả lời bởi AI</span>
                        {msg.time && <span>• {msg.time}</span>}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[78%] rounded-2xl rounded-tr-md bg-[#F97316] px-3.5 py-2.5 text-[14px] leading-relaxed text-white shadow-sm">
                    {msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt={msg.imageName || 'Ảnh đính kèm'}
                        className="mb-2 max-h-44 w-full rounded-xl object-cover"
                      />
                    )}
                    {msg.text && <p>{msg.text}</p>}
                    {msg.time && (
                      <p className="mt-1 text-right text-[10px] text-white/80">
                        {msg.time}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 2 && !isTyping && (
              <div className="flex flex-wrap gap-2 pl-10">
                {QUICK_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSend(item)}
                    className="rounded-full border border-orange-200 bg-orange-50/70 px-3 py-1.5 text-xs font-medium text-[#EA580C] transition hover:border-orange-400 hover:bg-orange-100"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {isTyping && (
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-orange-50 text-[#F97316]">
                  <PawOutlineIcon className="h-5 w-5" />
                </div>
                <div className="rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3.5 py-2.5 text-xs text-gray-500">
                  PawJoyAI đang trả lời...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Ô nhập tin nhắn + đính kèm ảnh */}
          <footer className="border-t border-gray-100 bg-white px-4 pb-2.5 pt-2.5">
            {pendingImage && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50/60 p-1.5">
                <img
                  src={pendingImage.url}
                  alt={pendingImage.name}
                  className="h-10 w-10 rounded-lg object-cover"
                />
                <span className="flex-1 truncate text-xs text-gray-700">
                  {pendingImage.name}
                </span>
                <button
                  type="button"
                  onClick={handleRemovePendingImage}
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
              className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50/70 py-1.5 pl-2 pr-1.5 transition focus-within:border-[#F97316] focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-100"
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-orange-100 hover:text-[#EA580C]"
              >
                <ImageIcon className="h-4 w-4" />
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                maxLength={1000}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập câu hỏi của bạn..."
                className="flex-1 bg-transparent text-[14px] text-gray-800 placeholder:text-gray-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={(!input.trim() && !pendingImage) || isTyping}
                aria-label="Gửi tin nhắn cho PawJoyAI"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-white transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:bg-orange-100 disabled:text-orange-300"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-2 text-center text-[10.5px] text-gray-400">
              Được hỗ trợ bởi PawJoyAI
            </p>
          </footer>
        </section>
      )}

      {/* Nút tròn nổi phía dưới (PawJoyAI) */}
      <div className="group fixed bottom-5 right-5 z-50 flex items-center">
        {!isOpen && (
          <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-md transition group-hover:opacity-100">
            PawJoyAI
          </span>
        )}

        <button
          type="button"
          onClick={handleToggle}
          aria-label={isOpen ? 'Đóng PawJoyAI' : 'Mở PawJoyAI'}
          className="relative flex h-20 w-20 items-center justify-center rounded-full border border-orange-100 bg-white shadow-[0_6px_24px_rgba(249,115,22,0.28)] transition duration-200 hover:scale-105 hover:shadow-[0_8px_28px_rgba(249,115,22,0.38)] active:scale-95"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A1A] to-[#EA580C] text-white shadow-sm">
            {isOpen ? (
              <CloseIcon className="h-7 w-7" />
            ) : (
              <PawOutlineIcon className="h-9 w-9" />
            )}
          </span>

          {!isOpen && hasUnread && (
            <span className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full border-2 border-white bg-red-500" />
          )}
        </button>
      </div>
    </>
  );
}
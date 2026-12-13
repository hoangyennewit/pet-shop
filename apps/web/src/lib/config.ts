// Địa chỉ API dùng chung cho cả web.
//
// - Trình duyệt luôn dùng NEXT_PUBLIC_API_URL (vd: http://localhost:3001/v1).
// - Code chạy phía server của Next.js trong Docker dùng API_INTERNAL_URL
//   (vd: http://api:3001/v1), vì "localhost" trong container là chính nó.
// - Khi chạy pnpm dev trên máy, không có API_INTERNAL_URL nên tự dùng
//   NEXT_PUBLIC_API_URL.
export const API_URL =
  typeof window === "undefined"
    ? (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL)
    : process.env.NEXT_PUBLIC_API_URL;
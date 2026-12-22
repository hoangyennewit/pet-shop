import { randomInt } from 'node:crypto';

// Bỏ 0/O và 1/I để mã dễ đọc, dễ gõ
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Ví dụ: PJ20261219K7XM4Q */
export function generateOrderCode(now = new Date()) {
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  let tail = '';
  for (let i = 0; i < 6; i++) tail += ALPHABET[randomInt(ALPHABET.length)];
  return `PJ${ymd}${tail}`;
}

const ORDER_CODE_PATTERN = new RegExp(`PJ\\d{8}[${ALPHABET}]{6}`, 'i');

export function extractOrderCode(text: string): string | null {
  const match = text.match(/DH\d{8}-\d{4,9}(?!\d)/i) ?? text.match(ORDER_CODE_PATTERN);
  return match ? match[0].toUpperCase() : null;
}
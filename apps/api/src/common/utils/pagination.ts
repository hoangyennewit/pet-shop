import type { Paginated } from '@pet-shop/shared';

export function paginated<T>(items: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Thoát ký tự đặc biệt của LIKE/ILIKE để tìm kiếm theo nghĩa đen. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

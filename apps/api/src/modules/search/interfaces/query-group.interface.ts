/**
 * Một "ý" trong câu tìm kiếm cùng các cách nói khác của nó.
 * Mỗi alternative là một cụm từ đã tách thành các từ (cụm nhiều từ phải đứng liền nhau).
 */
export interface QueryGroup {
  alternatives: string[][];
  expanded: boolean;
}
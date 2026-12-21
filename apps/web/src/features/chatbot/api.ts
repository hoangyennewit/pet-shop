import { apiRequest } from '@/lib/api-request';

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface ChatbotResponse {
  reply: string;
  mode: 'GENERAL' | 'PRODUCT_IN_STOCK' | 'PRODUCT_NOT_IN_STOCK';
  products: {
    id: string | number;
    name: string;
    price: number;
  }[];
}

export function sendChatMessage(
  message: string,
  history: ChatHistoryItem[],
  signal?: AbortSignal,
): Promise<ChatbotResponse> {
  return apiRequest<ChatbotResponse>('/chatbot/message', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
    signal,
  });
}

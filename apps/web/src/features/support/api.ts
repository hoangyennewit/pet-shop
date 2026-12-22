import { apiRequest } from '@/lib/api-request';

export interface SupportMessage {
  id: number;
  fromStaff: boolean;
  senderName: string | null;
  body: string;
  image: string | null;
  createdAt: string;
}

export interface SupportConversation {
  id: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastMessageAt: string;
  unread: number;
}

export interface SupportThread {
  messages: SupportMessage[];
  /** Chỉ có ở phía khách: số tin của nhân viên chưa đọc. */
  unread?: number;
}

export interface OutgoingMessage {
  body?: string;
  image?: string;
}

const STAFF = '/support/staff/conversations';

function post<T>(path: string, data: unknown) {
  return apiRequest<T>(path, { method: 'POST', body: JSON.stringify(data) });
}

export const customerSupportApi = {
  thread: (after: number) => apiRequest<SupportThread>(`/support/messages?after=${after}`),
  send: (message: OutgoingMessage) => post<SupportMessage>('/support/messages', message),
  markRead: (messageId: number) => post<void>('/support/read', { messageId }),
};

export const staffSupportApi = {
  conversations: () => apiRequest<SupportConversation[]>(STAFF),
  thread: (id: string, after: number) =>
    apiRequest<SupportThread>(`${STAFF}/${id}/messages?after=${after}`),
  send: (id: string, message: OutgoingMessage) =>
    post<SupportMessage>(`${STAFF}/${id}/messages`, message),
  markRead: (id: string, messageId: number) => post<void>(`${STAFF}/${id}/read`, { messageId }),
};

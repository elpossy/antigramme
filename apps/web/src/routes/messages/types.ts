import type { PublicUser } from '../../lib/user';

export interface Conversation {
  id: string;
  isGroup: boolean;
  createdAt: string;
  unreadCount: number;
  participants: PublicUser[];
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt: string | null;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

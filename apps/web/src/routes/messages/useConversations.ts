import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { displayName } from '../../lib/user';
import type { Conversation } from './types';

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.get<Conversation[]>('/conversations'),
  });
}

export function conversationTitle(conversation: Conversation): string {
  return conversation.participants.map(displayName).join(', ') || 'Conversation';
}

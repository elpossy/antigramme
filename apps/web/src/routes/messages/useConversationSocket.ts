import { useEffect } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { socket } from '../../lib/socket';
import type { Message, Page } from './types';

export function useConversationSocket(conversationId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket.connected) socket.connect();

    socket.emit('conversation:join', { conversationId }, (res: { error?: string }) => {
      if (res.error) console.error(res.error);
    });

    const handleNewMessage = (message: Message) => {
      if (message.conversationId !== conversationId) return;
      queryClient.setQueryData<InfiniteData<Page<Message>>>(['messages', conversationId], (old) => {
        if (!old) return old;
        const [firstPage, ...rest] = old.pages;
        return {
          ...old,
          pages: [{ ...firstPage, items: [message, ...firstPage.items] }, ...rest],
        };
      });
    };

    socket.on('message:new', handleNewMessage);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.disconnect();
    };
  }, [conversationId, queryClient]);

  const sendMessage = (content: string) => {
    socket.emit('message:send', { conversationId, content }, (res: { error?: string }) => {
      if (res.error) console.error(res.error);
    });
  };

  return { sendMessage };
}

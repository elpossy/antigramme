import { useEffect } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { socket } from '../../lib/socket';
import type { Message, Page } from './types';

// Une seule connexion pour toute l'app connectée : messages et non-lus en direct.
export function useRealtime(userId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const onMessage = (message: Message) => {
      queryClient.setQueryData<InfiniteData<Page<Message>>>(['messages', message.conversationId], (old) => {
        if (!old || old.pages.some((page) => page.items.some((m) => m.id === message.id))) return old;
        const [first, ...rest] = old.pages;
        return { ...old, pages: [{ ...first!, items: [message, ...first!.items] }, ...rest] };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };
    // Après une coupure, on recharge ce qui a pu être manqué.
    const onConnect = () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    };

    socket.on('message:new', onMessage);
    socket.on('connect', onConnect);
    socket.connect();

    return () => {
      socket.off('message:new', onMessage);
      socket.off('connect', onConnect);
      socket.disconnect();
    };
  }, [userId, queryClient]);
}

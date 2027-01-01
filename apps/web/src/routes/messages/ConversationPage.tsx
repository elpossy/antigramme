import { useParams } from 'react-router';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { api } from '../../lib/api-client';
import { useSession } from '../../lib/auth-client';
import { socket } from '../../lib/socket';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { Loader } from '../../components/Loader';
import { conversationTitle, useConversations } from './useConversations';
import type { Message, Page } from './types';

export function ConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversation = useConversations().data?.find((c) => c.id === conversationId);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      api.get<Page<Message>>(
        `/conversations/${conversationId}/messages${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ''}`,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  // L'API renvoie du plus récent au plus ancien : on inverse pour la lecture.
  const messages = (data?.pages.flatMap((p) => p.items) ?? []).slice().reverse();
  const latestId = messages.at(-1)?.id;
  const unread = conversation?.unreadCount ?? 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [latestId]);

  // Marque comme lu uniquement si l'onglet est réellement visible.
  useEffect(() => {
    const markRead = () => {
      if (!unread || document.visibilityState !== 'visible') return;
      api
        .post(`/conversations/${conversationId}/read`)
        .then(() => queryClient.invalidateQueries({ queryKey: ['conversations'] }))
        .catch(() => {});
    };
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [conversationId, unread, latestId, queryClient]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setError(null);
    setDraft('');
    try {
      const res: { error?: string } = await socket
        .timeout(5000)
        .emitWithAck('message:send', { conversationId, content });
      if (res.error) throw new Error(res.error);
    } catch (err) {
      setDraft(content);
      setError(err instanceof Error && !err.message.includes('timed out') ? err.message : 'Connexion perdue, réessaie');
    }
  };

  return (
    <main className="page chat">
      <h1 className="page-title">{conversation ? conversationTitle(conversation) : 'Conversation'}</h1>
      <div className="chat-messages">
        {isLoading && <Loader />}
        {hasNextPage && (
          <Button variant="ghost" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            Messages plus anciens
          </Button>
        )}
        {messages.map((message) => {
          const mine = message.senderId === session?.user.id;
          return (
            <div key={message.id} className={mine ? 'bubble-row mine' : 'bubble-row'}>
              <div className="bubble">
                <p className="content">{message.content}</p>
                <time>
                  {new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </time>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <ErrorBanner message={error} />}
      <form onSubmit={onSubmit} className="composer">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Écrire un message…"
          aria-label="Message"
          maxLength={4000}
        />
        <Button type="submit" style={{ width: 'auto' }}>
          Envoyer
        </Button>
      </form>
    </main>
  );
}

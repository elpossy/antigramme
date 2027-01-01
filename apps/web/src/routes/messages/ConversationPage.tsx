import { useParams } from 'react-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { api } from '../../lib/api-client';
import { useSession } from '../../lib/auth-client';
import { useConversationSocket } from './useConversationSocket';
import { Button } from '../../components/ui/Button';
import type { Message, Page } from './types';

export function ConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { data: session } = useSession();
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data } = useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      api.get<Page<Message>>(
        `/conversations/${conversationId}/messages${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ''}`,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!conversationId,
  });

  const { sendMessage } = useConversationSocket(conversationId!);

  // L'API renvoie chaque page du plus récent au plus ancien (pagination) —
  // un seul reverse() global suffit pour l'ordre naturel de lecture (haut → bas).
  const messages = (data?.pages.flatMap((p) => p.items) ?? []).slice().reverse();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(draft.trim());
    setDraft('');
  };

  return (
    <main
      style={{
        maxWidth: 600,
        margin: '0 auto',
        padding: 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 60px)',
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 'var(--space-4)' }}>
        {messages.map((message) => {
          const isMine = message.senderId === session?.user.id;
          return (
            <div key={message.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 'var(--space-2)' }}>
              <div
                style={{
                  maxWidth: '75%',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius)',
                  background: isMine ? 'var(--color-pine)' : 'white',
                  color: isMine ? 'white' : 'var(--color-ink)',
                  border: isMine ? 'none' : '1px solid var(--color-line)',
                }}
              >
                <p style={{ margin: 0 }}>{message.content}</p>
                <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', opacity: 0.7, marginTop: 'var(--space-1)' }}>
                  {new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSubmit} style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Écrire un message…"
          style={{
            flex: 1,
            padding: 'var(--space-3)',
            border: '1px solid var(--color-line)',
            borderRadius: 'var(--radius)',
            fontFamily: 'var(--font-body)',
          }}
        />
        <Button type="submit" style={{ width: 'auto', padding: '0.6rem 1.5rem' }}>
          Envoyer
        </Button>
      </form>
    </main>
  );
}

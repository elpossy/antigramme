import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../lib/api-client';
import type { Conversation } from './types';

export function ConversationsListPage() {
  const { data } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.get<Conversation[]>('/conversations'),
  });

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-4)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: 'var(--space-6)' }}>Messages</h1>
      {data?.length === 0 && <p style={{ color: 'var(--color-muted)' }}>Aucune conversation pour l'instant</p>}
      {data?.map((conv) => (
        <Link
          key={conv.id}
          to={`/messages/${conv.id}`}
          style={{ display: 'block', padding: 'var(--space-3) 0', borderBottom: '1px solid var(--color-line)', color: 'var(--color-ink)' }}
        >
          {conv.isGroup ? 'Groupe' : 'Conversation'}
        </Link>
      ))}
    </main>
  );
}

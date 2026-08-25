import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../lib/api-client';
import type { PublicUser } from './types';

interface Suggestion {
  userId: string;
  mutualFriends: number;
}

function SuggestionRow({ suggestion }: { suggestion: Suggestion }) {
  const { data: user } = useQuery({
    queryKey: ['user', suggestion.userId],
    queryFn: () => api.get<PublicUser>(`/users/${suggestion.userId}`),
  });

  return (
    <Link
      to={`/profile/${suggestion.userId}`}
      style={{
        display: 'block',
        padding: 'var(--space-3) 0',
        borderBottom: '1px solid var(--color-line)',
        color: 'var(--color-ink)',
      }}
    >
      <span>{user ? `@${user.username}` : '…'}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-muted)', marginLeft: 'var(--space-2)' }}>
        {suggestion.mutualFriends} ami{suggestion.mutualFriends > 1 ? 's' : ''} en commun
      </span>
    </Link>
  );
}

export function FriendSuggestions() {
  const { data } = useQuery({
    queryKey: ['friend-suggestions'],
    queryFn: () => api.get<{ items: Suggestion[] }>('/me/friend-suggestions'),
  });

  if (!data?.items.length) return null;

  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: 'var(--space-2)' }}>Suggestions</h2>
      {data.items.map((s) => (
        <SuggestionRow key={s.userId} suggestion={s} />
      ))}
    </div>
  );
}

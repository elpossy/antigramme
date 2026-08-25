import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { useSession } from '../../lib/auth-client';
import { FollowButton } from './FollowButton';
import { FriendButton } from './FriendButton';
import type { PublicUser } from './types';

export function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { data: session } = useSession();

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => api.get<PublicUser>(`/users/${userId}`),
    enabled: !!userId,
  });

  if (isLoading) return <p style={{ padding: 'var(--space-8)', color: 'var(--color-muted)' }}>Chargement…</p>;
  if (!user) return <p style={{ padding: 'var(--space-8)' }}>Introuvable</p>;

  const isMe = session?.user.id === userId;

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-4)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem' }}>
        {user.firstName || `@${user.username}`}
      </h1>
      <p style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)', marginBottom: 'var(--space-4)' }}>
        @{user.username}
      </p>

      {!isMe && (
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <FollowButton userId={user.id} />
          <FriendButton userId={user.id} />
        </div>
      )}
    </main>
  );
}

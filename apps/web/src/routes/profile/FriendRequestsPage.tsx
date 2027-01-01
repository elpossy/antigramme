import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../lib/api-client';
import { Button } from '../../components/ui/Button';
import { displayName, type PublicUser } from '../../lib/user';
import { Loader } from '../../components/Loader';

interface PendingRequest {
  from: string;
  since: string;
  user: PublicUser;
}

export function FriendRequestsPage() {
  const queryClient = useQueryClient();
  const queryKey = ['friend-requests'];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => api.get<PendingRequest[]>('/me/friend-requests'),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });
  const accept = useMutation({ mutationFn: (from: string) => api.post(`/users/${from}/friend-request/accept`), onSuccess: invalidate });
  const decline = useMutation({ mutationFn: (from: string) => api.delete(`/users/${from}/friend-request`), onSuccess: invalidate });

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-4)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: 'var(--space-6)' }}>
        Demandes d'amis
      </h1>
      {isLoading && <Loader />}
      {data?.length === 0 && <p style={{ color: 'var(--color-muted)' }}>Aucune demande en attente</p>}
      {data?.map((req) => (
        <div
          key={req.from}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: 'var(--space-3) 0',
            borderBottom: '1px solid var(--color-line)',
          }}
        >
          <Link to={`/profile/${req.from}`} style={{ color: 'var(--color-ink)' }}>
            {displayName(req.user)}
          </Link>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Button style={{ width: 'auto', padding: '0.4rem 1rem' }} onClick={() => accept.mutate(req.from)}>
              Accepter
            </Button>
            <Button variant="ghost" style={{ width: 'auto', padding: '0.4rem 1rem' }} onClick={() => decline.mutate(req.from)}>
              Refuser
            </Button>
          </div>
        </div>
      ))}
    </main>
  );
}

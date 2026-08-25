import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { Button } from '../../components/ui/Button';

type FriendStatus = 'none' | 'pending-sent' | 'pending-received' | 'accepted';

export function FriendButton({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['friend-status', userId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => api.get<{ status: FriendStatus }>(`/users/${userId}/friend-status`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });
  const sendRequest = useMutation({ mutationFn: () => api.post(`/users/${userId}/friend-request`), onSuccess: invalidate });
  const accept = useMutation({ mutationFn: () => api.post(`/users/${userId}/friend-request/accept`), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: () => api.delete(`/users/${userId}/friend-request`), onSuccess: invalidate });

  const btnStyle = { width: 'auto', padding: '0.5rem 1rem' } as const;
  const status = data?.status ?? 'none';

  if (status === 'accepted') {
    return (
      <Button variant="ghost" style={btnStyle} onClick={() => remove.mutate()}>
        Amis · retirer
      </Button>
    );
  }
  if (status === 'pending-sent') {
    return (
      <Button variant="ghost" style={btnStyle} onClick={() => remove.mutate()}>
        Demande envoyée · annuler
      </Button>
    );
  }
  if (status === 'pending-received') {
    return (
      <Button style={btnStyle} onClick={() => accept.mutate()}>
        Accepter la demande
      </Button>
    );
  }
  return (
    <Button style={btnStyle} onClick={() => sendRequest.mutate()}>
      Ajouter en ami
    </Button>
  );
}

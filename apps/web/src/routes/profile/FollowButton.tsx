import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { Button } from '../../components/ui/Button';

export function FollowButton({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['follow-status', userId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => api.get<{ following: boolean }>(`/users/${userId}/follow-status`),
  });

  const mutation = useMutation({
    mutationFn: () =>
      data?.following ? api.delete(`/users/${userId}/follow`) : api.post(`/users/${userId}/follow`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <Button
      variant={data?.following ? 'ghost' : 'primary'}
      style={{ width: 'auto', padding: '0.5rem 1rem' }}
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
    >
      {data?.following ? 'Suivi(e)' : 'Suivre'}
    </Button>
  );
}

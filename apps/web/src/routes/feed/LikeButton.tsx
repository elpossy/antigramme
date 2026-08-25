import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api-client';

interface LikeSummary {
  count: number;
  likedByMe: boolean;
}

export function LikeButton({ postId }: { postId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['likes', postId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => api.get<LikeSummary>(`/posts/${postId}/likes`),
  });

  const mutation = useMutation({
    mutationFn: () =>
      data?.likedByMe
        ? api.delete<LikeSummary>(`/posts/${postId}/likes`)
        : api.post<LikeSummary>(`/posts/${postId}/likes`),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<LikeSummary>(queryKey);
      if (previous) {
        queryClient.setQueryData<LikeSummary>(queryKey, {
          count: previous.likedByMe ? previous.count - 1 : previous.count + 1,
          likedByMe: !previous.likedByMe,
        });
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <button
      onClick={() => mutation.mutate()}
      style={{
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        color: data?.likedByMe ? 'var(--color-pine)' : 'var(--color-muted)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.875rem',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
      }}
    >
      {data?.likedByMe ? '♥' : '♡'} {data?.count ?? 0}
    </button>
  );
}

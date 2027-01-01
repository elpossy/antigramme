import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCommentSchema, type CreateCommentInput } from '@mon-app/shared';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { Button } from '../../components/ui/Button';
import { displayName } from '../../lib/user';
import type { Comment, Page } from './types';

export function CommentSection({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const queryKey = ['comments', postId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => api.get<Page<Comment>>(`/posts/${postId}/comments`),
    enabled: open,
  });

  const { register, handleSubmit, reset } = useForm<CreateCommentInput>({
    resolver: zodResolver(createCommentSchema),
  });

  const mutation = useMutation({
    mutationFn: (input: CreateCommentInput) => api.post(`/posts/${postId}/comments`, input),
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey });
    },
  });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-muted)', fontSize: '0.875rem' }}
      >
        Commentaires
      </button>
    );
  }

  return (
    <div style={{ marginTop: 'var(--space-3)', paddingTop: 'var(--space-3)', borderTop: '1px solid var(--color-line)' }}>
      {data?.items.map((comment) => (
        <p key={comment.id} className="content" style={{ fontSize: '0.875rem', marginBottom: 'var(--space-2)' }}>
          {comment.author && <strong>{displayName(comment.author)} </strong>}
          {comment.content}
        </p>
      ))}
      <form onSubmit={handleSubmit((input) => mutation.mutate(input))} style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <input
          placeholder="Ajouter un commentaire…"
          {...register('content')}
          style={{
            flex: 1,
            minWidth: 0,
            padding: 'var(--space-2)',
            border: '1px solid var(--color-line)',
            borderRadius: 'var(--radius)',
            fontFamily: 'var(--font-body)',
          }}
        />
        <Button type="submit" disabled={mutation.isPending} style={{ width: 'auto', padding: '0.5rem 1rem' }}>
          Envoyer
        </Button>
      </form>
    </div>
  );
}

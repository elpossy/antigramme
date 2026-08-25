import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPostSchema, type CreatePostInput } from '@mon-app/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';

export function CreatePostForm() {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePostInput>({ resolver: zodResolver(createPostSchema) });

  const mutation = useMutation({
    mutationFn: (data: CreatePostInput) => api.post('/posts', data),
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (err: any) => setServerError(err.message ?? 'Impossible de publier'),
  });

  return (
    <form
      onSubmit={handleSubmit((data) => {
        setServerError(null);
        mutation.mutate(data);
      })}
      style={{ marginBottom: 'var(--space-8)' }}
    >
      {serverError && <ErrorBanner message={serverError} />}
      <textarea
        placeholder="Quoi de neuf ?"
        rows={3}
        {...register('content')}
        style={{
          width: '100%',
          padding: 'var(--space-3)',
          border: '1px solid var(--color-line)',
          borderRadius: 'var(--radius)',
          fontFamily: 'var(--font-body)',
          fontSize: '1rem',
          resize: 'vertical',
          marginBottom: 'var(--space-2)',
        }}
      />
      {errors.content && (
        <p style={{ color: 'var(--color-danger)', fontSize: '0.8rem', marginBottom: 'var(--space-2)' }}>
          {errors.content.message}
        </p>
      )}
      <Button type="submit" disabled={mutation.isPending} style={{ width: 'auto', padding: '0.6rem 1.5rem' }}>
        {mutation.isPending ? 'Publication…' : 'Publier'}
      </Button>
    </form>
  );
}

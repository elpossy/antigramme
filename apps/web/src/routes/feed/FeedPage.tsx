import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../../lib/api-client';
import { Loader } from '../../components/Loader';
import { CreatePostForm } from './CreatePostForm';
import { PostCard } from './PostCard';
import { DateDivider } from './DateDivider';
import { FriendSuggestions } from '../profile/FriendSuggestions';
import type { Post, Page } from './types';

export function FeedPage() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      api.get<Page<Post>>(`/posts${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ''}`),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const posts = data?.pages.flatMap((page) => page.items) ?? [];

  // Regroupe par jour pour insérer les séparateurs chronologiques —
  // la signature visuelle définie dans DESIGN.md.
  let lastDateKey = '';

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-4)' }}>
      <CreatePostForm />
      <FriendSuggestions />

      {isLoading && <Loader />}

      {posts.map((post) => {
        const createdAt = new Date(post.createdAt);
        const dateKey = createdAt.toDateString();
        const showDivider = dateKey !== lastDateKey;
        lastDateKey = dateKey;

        return (
          <div key={post.id}>
            {showDivider && <DateDivider date={createdAt} />}
            <PostCard post={post} />
          </div>
        );
      })}

      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          style={{
            width: '100%',
            padding: 'var(--space-3)',
            marginTop: 'var(--space-4)',
            border: '1px solid var(--color-line)',
            borderRadius: 'var(--radius)',
            background: 'transparent',
            cursor: 'pointer',
            color: 'var(--color-muted)',
          }}
        >
          {isFetchingNextPage ? 'Chargement…' : 'Voir plus'}
        </button>
      )}
    </main>
  );
}

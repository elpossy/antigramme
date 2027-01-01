import { Link } from 'react-router';
import { displayName } from '../../lib/user';
import { LikeButton } from './LikeButton';
import { CommentSection } from './CommentSection';
import type { Post } from './types';

export function PostCard({ post }: { post: Post }) {
  const time = new Date(post.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <article style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--color-line)' }}>
      {post.author && (
        <Link className="author" to={`/profile/${post.author.id}`}>
          {displayName(post.author)}
        </Link>
      )}
      <p className="content" style={{ marginBottom: 'var(--space-2)' }}>{post.content}</p>
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt=""
          style={{ maxWidth: '100%', borderRadius: 'var(--radius)', marginBottom: 'var(--space-2)' }}
        />
      )}
      <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-muted)', marginBottom: 'var(--space-2)' }}>
        {time}
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
        <LikeButton postId={post.id} />
      </div>
      <CommentSection postId={post.id} />
    </article>
  );
}
